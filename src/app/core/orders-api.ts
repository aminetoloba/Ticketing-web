import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './api-config';
import { CreateOrderRequest, GuestCreateOrderRequest, GuestOrderDto, OrderDto } from './models';

@Injectable({ providedIn: 'root' })
export class OrdersApi {
  private readonly http = inject(HttpClient);

  create(request: CreateOrderRequest) {
    return this.http.post<OrderDto>(`${API_URL}/orders`, request);
  }

  createGuest(request: GuestCreateOrderRequest) {
    return this.http.post<GuestOrderDto>(`${API_URL}/guest/orders`, request);
  }

  // Avec un jeton : commande d'un invité. Sans jeton : commande d'un utilisateur connecté.
  get(id: string, token?: string | null) {
    return token
      ? this.http.get<OrderDto>(`${API_URL}/guest/orders/${id}`, { params: { token } })
      : this.http.get<OrderDto>(`${API_URL}/orders/${id}`);
  }

  mine() {
    return this.http.get<OrderDto[]>(`${API_URL}/orders/mine`);
  }

  pay(id: string, paymentMethod: string, token?: string | null) {
    return token
      ? this.http.post<OrderDto>(
          `${API_URL}/guest/orders/${id}/pay`, { paymentMethod }, { params: { token } })
      : this.http.post<OrderDto>(`${API_URL}/orders/${id}/pay`, { paymentMethod });
  }

  requestRefund(id: string) {
    return this.http.post<OrderDto>(`${API_URL}/orders/${id}/refund-request`, {});
  }

  // Rattache une commande d'invité au compte connecté
  claim(id: string, token: string) {
    return this.http.post<OrderDto>(`${API_URL}/orders/${id}/claim`, null, { params: { token } });
  }
}