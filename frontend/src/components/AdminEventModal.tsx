import { useEffect, useState, type FormEvent } from 'react';
import type { CreateEventPayload, EventItem } from '../types/api';
import { toLocalDateTimeInputValue } from '../utils/format';
import { ModalDialog } from './ModalDialog';

interface AdminEventModalProps {
  open: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSubmit: (payload: CreateEventPayload, eventId?: string) => Promise<void>;
}

const CATEGORY_OPTIONS = ['concert', 'conference', 'sports', 'theatre'];

export function AdminEventModal({
  open,
  editingEvent,
  onClose,
  onSubmit,
}: AdminEventModalProps) {
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('concert');
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('50');
  const [seatsAvailable, setSeatsAvailable] = useState('100');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitting(false);

    if (editingEvent) {
      setEventCode(editingEvent.eventCode);
      setName(editingEvent.name);
      setVenue(editingEvent.venue);
      setCategory(editingEvent.category);
      setDateTime(toLocalDateTimeInputValue(editingEvent.dateTime));
      setTicketPrice(String(editingEvent.ticketPrice));
      setSeatsAvailable(String(editingEvent.seatsAvailable));
    } else {
      setEventCode('');
      setName('');
      setVenue('');
      setCategory('concert');
      setDateTime(toLocalDateTimeInputValue());
      setTicketPrice('50');
      setSeatsAvailable('100');
    }
  }, [open, editingEvent]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedDate = new Date(dateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Please provide a valid date and time.');
      return;
    }

    const price = Number(ticketPrice);
    const seats = Number(seatsAvailable);

    if (!Number.isFinite(price) || price < 0) {
      setError('Ticket price must be a non-negative number.');
      return;
    }
    if (!Number.isInteger(seats) || seats < 0) {
      setError('Seats available must be a non-negative whole number.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          eventCode: eventCode.trim(),
          name: name.trim(),
          venue: venue.trim(),
          category,
          dateTime: parsedDate.toISOString(),
          ticketPrice: price,
          seatsAvailable: seats,
        },
        editingEvent?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId="admin-event-modal-title"
      title={editingEvent ? 'Update Event' : 'Create New Event'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="event-code"
              className="mb-1 block text-sm font-medium text-slate-800"
            >
              Event code
            </label>
            <input
              id="event-code"
              name="eventCode"
              type="text"
              required
              autoFocus
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
              placeholder="CON-2027-01"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="event-category"
              className="mb-1 block text-sm font-medium text-slate-800"
            >
              Category
            </label>
            <select
              id="event-category"
              name="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt.charAt(0).toUpperCase() + opt.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="event-name"
            className="mb-1 block text-sm font-medium text-slate-800"
          >
            Event name
          </label>
          <input
            id="event-name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Midnight Synth Live"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="event-venue"
            className="mb-1 block text-sm font-medium text-slate-800"
          >
            Venue
          </label>
          <input
            id="event-venue"
            name="venue"
            type="text"
            required
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Starlight Amphitheatre"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="event-datetime"
            className="mb-1 block text-sm font-medium text-slate-800"
          >
            Date & time
          </label>
          <input
            id="event-datetime"
            name="dateTime"
            type="datetime-local"
            required
            value={dateTime}
            onChange={(e) => setDateTime(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="event-price"
              className="mb-1 block text-sm font-medium text-slate-800"
            >
              Ticket price ($)
            </label>
            <input
              id="event-price"
              name="ticketPrice"
              type="number"
              min="0"
              step="0.01"
              required
              value={ticketPrice}
              onChange={(e) => setTicketPrice(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="event-seats"
              className="mb-1 block text-sm font-medium text-slate-800"
            >
              Seats available
            </label>
            <input
              id="event-seats"
              name="seatsAvailable"
              type="number"
              min="0"
              step="1"
              required
              value={seatsAvailable}
              onChange={(e) => setSeatsAvailable(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting
              ? 'Saving...'
              : editingEvent
              ? 'Save changes'
              : 'Create event'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
