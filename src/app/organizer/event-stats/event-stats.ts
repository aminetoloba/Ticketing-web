import { CurrencyPipe, PercentPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CURRENCY } from '../../core/api-config';
import { apiErrorMessage } from '../../core/api-error';
import { EventsApi } from '../../core/events-api';
import { EVENT_STATUS_LABELS } from '../../core/labels';
import { EventDto, EventStats } from '../../core/models';
import { BarChart } from '../../shared/bar-chart/bar-chart';

@Component({
  selector: 'app-event-stats',
  imports: [CurrencyPipe, PercentPipe, RouterLink, BarChart],
  templateUrl: './event-stats.html',
  styleUrl: './event-stats.scss',
})
export class EventStatsPage {
  private readonly api = inject(EventsApi);

  protected readonly eventId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  protected readonly currency = CURRENCY;
  protected readonly labels = EVENT_STATUS_LABELS;

  protected readonly event = signal<EventDto | null>(null);
  protected readonly stats = signal<EventStats | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly refreshing = signal(false);
  protected readonly updatedAt = signal<Date | null>(null);

  protected readonly dayLabels = computed(
    () => this.stats()?.salesByDay.map((d) => this.formatDay(d.date)) ?? [],
  );
  protected readonly dayTickets = computed(() => this.stats()?.salesByDay.map((d) => d.tickets) ?? []);
  protected readonly typeNames = computed(() => this.stats()?.byTicketType.map((t) => t.name) ?? []);
  protected readonly typeRevenue = computed(() => this.stats()?.byTicketType.map((t) => t.revenue) ?? []);

  constructor() {
    forkJoin({ event: this.api.get(this.eventId), stats: this.api.stats(this.eventId) }).subscribe({
      next: ({ event, stats }) => {
        this.event.set(event);
        this.stats.set(stats);
        this.updatedAt.set(new Date());
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(apiErrorMessage(error));
        this.loading.set(false);
      },
    });
  }

  protected refresh(): void {
    if (this.refreshing()) return;

    this.refreshing.set(true);
    this.error.set(null);

    this.api.stats(this.eventId).subscribe({
      next: (stats) => {
        this.stats.set(stats);
        this.updatedAt.set(new Date());
        this.refreshing.set(false);
      },
      error: (error: unknown) => {
        this.error.set(apiErrorMessage(error));
        this.refreshing.set(false);
      },
    });
  }

  protected percentOf(part: number, total: number): number {
    return total > 0 ? Math.min(100, (part / total) * 100) : 0;
  }

  // « 2026-11-18 » est un jour UTC : on l'affiche tel quel, sans décalage de fuseau
  private formatDay(date: string): string {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
  }
}