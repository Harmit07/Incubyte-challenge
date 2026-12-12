import { useEffect, useState, type FormEvent } from 'react';
import type { EventItem } from '../types/api';
import { formatCurrency, formatEventDateTime } from '../utils/format';
import { ModalDialog } from './ModalDialog';

interface BookingModalProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTickets(1);
    setError(null);
    setSubmitting(false);
  }, [event]);

  if (!event) return null;

  const totalPrice = event.ticketPrice * tickets;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(tickets) || tickets < 1) {
      setError('Please enter at least 1 whole ticket.');
      return;
    }
    if (tickets > event.seatsAvailable) {
      setError(`Only ${event.seatsAvailable} seat(s) are available.`);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book tickets');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={Boolean(event)}
      onClose={onClose}
      titleId="booking-modal-title"
      title={`Book Tickets — ${event.name}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
          <p className="font-medium text-slate-900">{event.venue}</p>
          <p className="mt-0.5 text-slate-600">
            {formatEventDateTime(event.dateTime)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {event.seatsAvailable} seats remaining ·{' '}
            {formatCurrency(event.ticketPrice)} per ticket
          </p>
        </div>

        <div>
          <label
            htmlFor="booking-tickets-input"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Number of tickets
          </label>
          <input
            id="booking-tickets-input"
            name="tickets"
            type="number"
            min={1}
            max={event.seatsAvailable}
            step={1}
            required
            autoFocus
            value={tickets}
            onChange={(e) => setTickets(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-500/20"
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3">
          <span className="text-sm font-medium text-indigo-900">Total price</span>
          <span className="text-lg font-bold text-indigo-700">
            {formatCurrency(Number.isFinite(totalPrice) ? totalPrice : 0)}
          </span>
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
              ? 'Booking...'
              : `Confirm Booking (${formatCurrency(
                  Number.isFinite(totalPrice) ? totalPrice : 0
                )})`}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
