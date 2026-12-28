import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './api-config';
import { TicketDto } from './models';

@Injectable({ providedIn: 'root' })
export class TicketsApi {
  private readonly http = inject(HttpClient);

  mine() {
    return this.http.get<TicketDto[]>(`${API_URL}/tickets/mine`);
  }

  // Billets d'une commande passée sans compte : le jeton du lien donne l'accès
  forOrder(orderId: string, token: string) {
    return this.http.get<TicketDto[]>(`${API_URL}/guest/orders/${orderId}/tickets`, {
      params: { token },
    });
  }

  // L'image arrive en « blob » (données brutes) : l'interceptor ajoute le token comme pour tout appel
  qr(id: string, guest?: { orderId: string; token: string }) {
    const url = guest
      ? `${API_URL}/guest/orders/${guest.orderId}/tickets/${id}/qr`
      : `${API_URL}/tickets/${id}/qr`;

    return this.http.get(url, {
      responseType: 'blob',
      params: guest ? { token: guest.token } : {},
    });
  }
}