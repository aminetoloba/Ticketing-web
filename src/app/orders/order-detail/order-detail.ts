import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, interval, map, switchMap } from 'rxjs';
import { CURRENCY } from '../../core/api-config';
import { apiErrorMessage } from '../../core/api-error';
import { EventsApi } from '../../core/events-api';
import { EventDto, OrderDto, OrderStatus } from '../../core/models';
import { OrdersApi } from '../../core/orders-api';

@Component({
  selector: 'app-order-detail',
  imports: [DatePipe, CurrencyPipe, RouterLink],
  templateUrl: './order-detail.html',
  styleUrl: './order-detail.scss',
})
export class OrderDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly ordersApi = inject(OrdersApi);
  private readonly eventsApi = inject(EventsApi);
  private readonly orderId = this.route.snapshot.paramMap.get('id') ?? '';
  protected readonly token = this.route.snapshot.queryParamMap.get('token');

  // Commande passée sans compte : le jeton du lien remplace la connexion
  protected readonly isGuest = this.token !== null;

  protected readonly currency = CURRENCY;
  protected readonly statusLabels: Record<OrderStatus, string> = {
    Pending: 'En attente de paiement',
    Paid: 'Payée',
    Expired: 'Expirée',
    Cancelled: 'Annulée',
  };

  protected readonly order = signal<OrderDto | null>(null);
  protected readonly event = signal<EventDto | null>(null);
  protected readonly ticketTypeNames = signal<Record<string, string>>({});
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

    // Jetons de test de la passerelle simulée de l'API
  protected readonly methods = [
    { value: 'tok_visa', label: 'Carte de test : paiement accepté' },
    { value: 'tok_chargeDeclined', label: 'Carte de test : paiement refusé' },
  ];
  protected readonly paymentMethod = signal('tok_visa');
  protected readonly paying = signal(false);
  protected readonly payError = signal<string | null>(null);
  protected readonly refunding = signal(false);
  protected readonly refundError = signal<string | null>(null);
  protected readonly refunded = signal(false);

  // Horloge du navigateur, mise à jour chaque seconde
  private readonly now = signal(Date.now());

  protected readonly msLeft = computed(() => {
    const order = this.order();
    return order ? Date.parse(order.expiresAt) - this.now() : 0;
  });

  // Une commande « En attente » dont le délai est passé est déjà perdue,
  // même si la tâche de fond de l'API ne l'a pas encore marquée « Expirée »
  protected readonly isExpired = computed(() => {
    const order = this.order();
    return !!order && (order.status === 'Expired' || (order.status === 'Pending' && this.msLeft() <= 0));
  });

  protected readonly isActive = computed(() => this.order()?.status === 'Pending' && !this.isExpired());

  // Le remboursement à la demande n'existe que pour un événement reporté, pendant la fenêtre,
  // et pour les commandes passées AVANT l'annonce du report (mêmes règles que l'API)
  protected readonly refundOffer = computed<'open' | 'late' | 'closed' | null>(() => {
    const order = this.order();
    const event = this.event();

    // Pas de remboursement à la demande pour une commande d'invité (pour l'instant)
    if (this.isGuest || !order || !event || order.status !== 'Paid') return null;
    if (event.status !== 'Postponed' || !event.postponedAt || !event.refundWindowEndsAt) return null;

    if (Date.parse(order.createdAt) >= Date.parse(event.postponedAt)) return 'late';
    if (this.now() > Date.parse(event.refundWindowEndsAt)) return 'closed';
    return 'open';
  });

  protected readonly countdown = computed(() => {
    const seconds = Math.max(0, Math.floor(this.msLeft() / 1000));
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  });

    constructor() {
      interval(1000)
        .pipe(takeUntilDestroyed())
        .subscribe(() => this.now.set(Date.now()));

      this.ordersApi
        .get(this.orderId, this.token)
        .pipe(
          switchMap((order) =>
            forkJoin({
              event: this.eventsApi.get(order.eventId),
              ticketTypes: this.eventsApi.ticketTypes(order.eventId),
            }).pipe(map((extra) => ({ order, ...extra }))),
          ),
        )
        .subscribe({
          next: ({ order, event, ticketTypes }) => {
            this.order.set(order);
            this.event.set(event);
            this.ticketTypeNames.set(Object.fromEntries(ticketTypes.map((t) => [t.id, t.name])));
            this.loading.set(false);
          },
          error: (error: unknown) => {
            const notFound = error instanceof HttpErrorResponse && error.status === 404;
            this.error.set(notFound ? 'Commande introuvable.' : apiErrorMessage(error));
            this.loading.set(false);
          },
        });
    }

    protected pay(): void {
      const order = this.order();

      // Le bouton est désactivé pendant l'envoi : un double clic ne paie pas deux fois
      if (!order || this.paying() || !this.isActive()) return;

      this.paying.set(true);
      this.payError.set(null);

      this.ordersApi.pay(order.id, this.paymentMethod(), this.token).subscribe({
        next: (paid) => {
          this.order.set(paid);
          this.paying.set(false);
        },
        error: (error: unknown) => {
          this.payError.set(apiErrorMessage(error));
          this.paying.set(false);

          // 402 (carte refusée) et réseau coupé : la commande n'a pas changé, on peut réessayer.
          // Sinon (expirée, annulée, payée ailleurs), on relit son état réel.
          const status = error instanceof HttpErrorResponse ? error.status : -1;
          if (status !== 402 && status !== 0) this.reloadOrder();
        },
    });
  }

  protected requestRefund(): void {
    const order = this.order();
    if (!order || this.refunding()) return;

    if (!confirm('Demander le remboursement de cette commande ? Vos billets seront annulés. Cette action est définitive.')) {
      return;
    }

    this.refunding.set(true);
    this.refundError.set(null);

    this.ordersApi.requestRefund(order.id).subscribe({
      next: (updated) => {
        this.order.set(updated);
        this.refunded.set(true);
        this.refunding.set(false);
      },
      error: (error: unknown) => {
        this.refundError.set(apiErrorMessage(error));
        this.refunding.set(false);

        // Sauf réseau coupé, on relit l'état réel : la commande a peut-être changé entre-temps
        if (error instanceof HttpErrorResponse && error.status !== 0) this.reloadOrder();
      },
    });
  }

  private reloadOrder(): void {
    this.ordersApi.get(this.orderId, this.token).subscribe({
      next: (order) => this.order.set(order),
      error: () => {
        // On garde l'affichage actuel : le message d'erreur du paiement est déjà visible
      },
    });
  }
}