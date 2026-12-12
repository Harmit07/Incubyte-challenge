import { useCallback, useEffect, useState } from 'react';
import { CalendarX2, Plus } from 'lucide-react';
import { eventsApi } from '../api/client';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { AdminEventModal } from '../components/AdminEventModal';
import { BookingModal } from '../components/BookingModal';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';
import { EventCard } from '../components/EventCard';
import { EventFilters } from '../components/EventFilters';
import { useAuth } from '../context/AuthContext';
import type {
  CreateEventPayload,
  EventItem,
  SearchEventsParams,
} from '../types/api';

export function DashboardPage() {
  const { isAdmin } = useAuth();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);

  const loadUpcoming = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await eventsApi.listUpcoming();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUpcoming();
  }, [loadUpcoming]);

  const handleSearch = async (params: SearchEventsParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await eventsApi.search(params);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBookConfirm = async (eventId: string, tickets: number) => {
    await eventsApi.book(eventId, tickets);
    setStatusMessage(`Successfully booked ${tickets} ticket(s)!`);
    await loadUpcoming();
  };

  const handleSaveEvent = async (
    payload: CreateEventPayload,
    eventId?: string
  ) => {
    if (eventId) {
      await eventsApi.update(eventId, payload);
      setStatusMessage(`Updated event "${payload.name}".`);
    } else {
      await eventsApi.create(payload);
      setStatusMessage(`Created new event "${payload.name}".`);
    }
    await loadUpcoming();
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    await eventsApi.addSeats(eventId, seats);
    setStatusMessage(`Added ${seats} seat(s) to event.`);
    await loadUpcoming();
  };

  const handleDeleteEvent = async (eventId: string) => {
    await eventsApi.remove(eventId);
    setStatusMessage('Event deleted.');
    await loadUpcoming();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-md sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-xs font-semibold tracking-wider text-indigo-100 uppercase">
            Live Ticket Box Office
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-indigo-100">
            Browse concerts, conferences, sports, and theatre performances.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setEventModalOpen(true);
            }}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 sm:self-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Event</span>
          </button>
        )}
      </section>

      <EventFilters
        onSearch={handleSearch}
        onReset={loadUpcoming}
        isLoading={loading}
      />

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold text-emerald-700 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-5 w-24 rounded-full bg-slate-200" />
              <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
              <div className="mt-4 space-y-2">
                <div className="h-4 w-2/3 rounded bg-slate-100" />
                <div className="h-4 w-1/2 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <CalendarX2
            className="mx-auto h-10 w-10 text-slate-400"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            No matching events found
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your search filters or reset to view all upcoming
            events.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isAdmin={isAdmin}
              onBook={setBookingEvent}
              onEdit={(target) => {
                setEditingEvent(target);
                setEventModalOpen(true);
              }}
              onAddSeats={setSeatsEvent}
              onDelete={setDeletingEvent}
            />
          ))}
        </div>
      )}

      <BookingModal
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
        onConfirm={handleBookConfirm}
      />

      <AdminEventModal
        open={eventModalOpen}
        editingEvent={editingEvent}
        onClose={() => setEventModalOpen(false)}
        onSubmit={handleSaveEvent}
      />

      <AddSeatsModal
        event={seatsEvent}
        onClose={() => setSeatsEvent(null)}
        onConfirm={handleAddSeats}
      />

      <DeleteConfirmModal
        event={deletingEvent}
        onClose={() => setDeletingEvent(null)}
        onConfirm={handleDeleteEvent}
      />
    </div>
  );
}
