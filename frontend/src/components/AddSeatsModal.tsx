import { useEffect, useState, type FormEvent } from 'react';
import type { EventItem } from '../types/api';
import { ModalDialog } from './ModalDialog';

interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirm: (eventId: string, seats: number) => Promise<void>;
}

export function AddSeatsModal({
  event,
  onClose,
  onConfirm,
}: AddSeatsModalProps) {
  const [seats, setSeats] = useState(25);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSeats(25);
    setError(null);
    setSubmitting(false);
  }, [event]);

  if (!event) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(seats) || seats < 1) {
      setError('Please enter a whole number of at least 1 seat.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, seats);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add seats');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={Boolean(event)}
      onClose={onClose}
      titleId="add-seats-modal-title"
      title={`Add Seats — ${event.name}`}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-600">
          Current seats available:{' '}
          <strong className="text-slate-900">{event.seatsAvailable}</strong>
        </p>

        <div>
          <label
            htmlFor="add-seats-input"
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Additional seats to add
          </label>
          <input
            id="add-seats-input"
            name="seats"
            type="number"
            min={1}
            step={1}
            required
            autoFocus
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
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
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? 'Adding...' : 'Add seats'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
