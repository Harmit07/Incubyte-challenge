import { useState } from 'react';
import type { EventItem } from '../types/api';
import { ModalDialog } from './ModalDialog';

interface DeleteConfirmModalProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirm: (eventId: string) => Promise<void>;
}

export function DeleteConfirmModal({
  event,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!event) return null;

  const handleDelete = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={Boolean(event)}
      onClose={onClose}
      titleId="delete-event-title"
      title="Delete event?"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{' '}
          <strong className="text-slate-900">{event.name}</strong> (
          <span className="font-mono text-xs">{event.eventCode}</span>)? This
          action cannot be undone.
        </p>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Keep event
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleDelete}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {submitting ? 'Deleting...' : 'Delete event'}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
