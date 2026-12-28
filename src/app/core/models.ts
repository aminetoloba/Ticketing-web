export type EventStatus = 'Draft' | 'Published' | 'Postponed' | 'Cancelled' | 'Completed';

export interface EventDto {
  id: string;
  title: string;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  status: EventStatus;
  organizerId: string;
  originalStartDate: string | null;
  originalEndDate: string | null;
  postponementReason: string | null;
  postponedAt: string | null;
  refundWindowEndsAt: string | null;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface EventQuery {
  search?: string;
  location?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export type Role = 'User' | 'Staff' | 'Admin' | 'SuperAdmin';

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role: 'User';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  userId: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface TicketTypeDto {
  id: string;
  eventId: string;
  name: string;
  price: number;
  totalQuantity: number;
  soldQuantity: number;
  remaining: number;
}

export type OrderStatus = 'Pending' | 'Paid' | 'Expired' | 'Cancelled';

export interface OrderItemDto {
  ticketTypeId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface OrderDto {
  id: string;
  eventId: string;
  status: OrderStatus;
  createdAt: string;
  expiresAt: string;
  totalAmount: number;
  items: OrderItemDto[];
}

export interface CreateOrderRequest {
  eventId: string;
  lines: { ticketTypeId: string; quantity: number }[];
}

export interface GuestCreateOrderRequest extends CreateOrderRequest {
  email: string;
  phone: string;
}

export interface GuestOrderDto {
  order: OrderDto;
  token: string;
}

export type TicketStatus = 'Valid' | 'Used' | 'Cancelled';

export interface TicketDto {
  id: string;
  orderId: string;
  eventId: string;
  eventTitle: string;
  eventLocation: string;
  eventStartDate: string;
  eventEndDate: string;
  eventStatus: EventStatus;
  ticketTypeName: string;
  status: TicketStatus;
  code: string;
}

export interface SaveEventRequest {
  title: string;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
}

export interface SaveTicketTypeRequest {
  name: string;
  price: number;
  totalQuantity: number;
}

export interface PostponeEventRequest {
  newStartDate: string;
  newEndDate: string;
  reason: string;
}

export interface CancelEventResultDto {
  event: EventDto;
  cancelledPendingOrders: number;
  refundedOrders: number;
  // Commandes à retraiter : relancer l'annulation, ou intervenir à la main
  failedOrderIds: string[];
}

export interface StaffMemberDto {
  staffId: string;
  email: string;
  fullName: string;
  assignedAt: string;
}

export interface CheckInResultDto {
  ticketId: string;
  ticketTypeName: string;
  status: TicketStatus;
  usedAt: string;
}

export interface UserDto {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface UserQuery {
  search?: string;
  role?: Role | '';
  page?: number;
  pageSize?: number;
}

export interface TicketTypeStats {
  ticketTypeId: string;
  name: string;
  price: number;
  capacity: number;
  sold: number;
  reserved: number;
  revenue: number;
  fillRate: number;
}

export interface DailySales {
  date: string;
  orders: number;
  tickets: number;
  revenue: number;
}

export interface EventStats {
  eventId: string;
  capacity: number;
  ticketsSold: number;
  ticketsReserved: number;
  ticketsRemaining: number;
  fillRate: number;
  revenue: number;
  refundedAmount: number;
  checkedIn: number;
  checkInRate: number;
  byTicketType: TicketTypeStats[];
  salesByDay: DailySales[];
}