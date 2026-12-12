import type {
  AuthResponse,
  BookingItem,
  CreateEventPayload,
  EventItem,
  SearchEventsParams,
  UpdateEventPayload,
} from '../types/api';

const TOKEN_STORAGE_KEY = 'stagepass_token';

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const headers = new Headers(options.headers);

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export const authApi = {
  register(payload: { name: string; email: string; password: string }) {
    return requestJson<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return requestJson<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const eventsApi = {
  listUpcoming() {
    return requestJson<EventItem[]>('/api/events');
  },
  search(params: SearchEventsParams) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && String(value).trim() !== '') {
        searchParams.set(key, String(value).trim());
      }
    });
    const qs = searchParams.toString();
    return requestJson<EventItem[]>(
      qs ? `/api/events/search?${qs}` : '/api/events'
    );
  },
  create(payload: CreateEventPayload) {
    return requestJson<EventItem>('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(eventId: string, payload: UpdateEventPayload) {
    return requestJson<EventItem>(`/api/events/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  remove(eventId: string) {
    return requestJson<{ message: string }>(`/api/events/${eventId}`, {
      method: 'DELETE',
    });
  },
  book(eventId: string, tickets: number) {
    return requestJson<BookingItem>(`/api/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
  },
  addSeats(eventId: string, seats: number) {
    return requestJson<EventItem>(`/api/events/${eventId}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
  },
};

export const bookingsApi = {
  getMyBookings() {
    return requestJson<BookingItem[]>('/api/bookings/me');
  },
  cancel(bookingId: string) {
    return requestJson<BookingItem>(`/api/bookings/${bookingId}/cancel`, {
      method: 'POST',
    });
  },
};
