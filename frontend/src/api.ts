import type { AppNotification, Book, RentalPeriod, Transaction, User } from './types';

const BASE_URL = '/api';

function getToken(): string | null {
  return localStorage.getItem('bookstore_token');
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem('bookstore_token', token);
  else localStorage.removeItem('bookstore_token');
}

export function getStoredToken(): string | null {
  return getToken();
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function request<T>(path: string, { method = 'GET', body, auth = true }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message =
      (data as { error?: string } | null)?.error ?? `Ошибка запроса (${res.status})`;
    throw new ApiError(message, res.status, data);
  }
  return data as T;
}

export const api = {
  register: (payload: { username: string; email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload: { username: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body: payload, auth: false }),
  me: () => request<{ user: User }>('/auth/me'),

  listBooks: (params: { category?: string; author?: string; sort?: string } = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v)) as Record<string, string>
    ).toString();
    return request<{ books: Book[] }>(`/books${qs ? `?${qs}` : ''}`);
  },
  facets: () => request<{ categories: string[]; authors: string[] }>('/books/facets', { auth: false }),
  getBook: (id: number | string) => request<{ book: Book }>(`/books/${id}`),
  createBook: (payload: Partial<Book>) =>
    request<{ book: Book }>('/books', { method: 'POST', body: payload }),
  updateBook: (id: number | string, payload: Partial<Book>) =>
    request<{ book: Book }>(`/books/${id}`, { method: 'PUT', body: payload }),
  deleteBook: (id: number | string) => request<{ ok: true }>(`/books/${id}`, { method: 'DELETE' }),

  purchase: (bookId: number) =>
    request<{ transaction: Transaction }>('/transactions/purchase', {
      method: 'POST',
      body: { book_id: bookId },
    }),
  rent: (bookId: number, period: RentalPeriod) =>
    request<{ transaction: Transaction }>('/transactions/rent', {
      method: 'POST',
      body: { book_id: bookId, period },
    }),
  myTransactions: () => request<{ transactions: Transaction[] }>('/transactions/mine'),
  returnRental: (id: number) =>
    request<{ ok: true }>(`/transactions/${id}/return`, { method: 'POST' }),
  allTransactions: () => request<{ transactions: Transaction[] }>('/transactions'),

  notifications: () => request<{ notifications: AppNotification[] }>('/notifications'),
  markNotificationRead: (id: number) =>
    request<{ ok: true }>(`/notifications/${id}/read`, { method: 'POST' }),
};
