import { Calendar, MapPin, Pencil, PlusCircle, Trash2, Users } from 'lucide-react';
import type { EventItem } from '../types/api';
import { formatCurrency, formatEventDateTime, isEventPast } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onEdit?: (event: EventItem) => void;
  onAddSeats?: (event: EventItem) => void;
  onDelete?: (event: EventItem) => void;
}

const CATEGORY_BADGES: Record<string, string> = {
  concert: 'bg-violet-50 text-violet-700 border-violet-200',
  conference: 'bg-sky-50 text-sky-700 border-sky-200',
  sports: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  theatre: 'bg-amber-50 text-amber-700 border-amber-200',
};

export function EventCard({
  event,
  isAdmin,
  onBook,
  onEdit,
  onAddSeats,
  onDelete,
}: EventCardProps) {
  const past = isEventPast(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;
  const bookDisabled = past || soldOut;

  const badgeStyle =
    CATEGORY_BADGES[event.category.toLowerCase()] ??
    'bg-slate-100 text-slate-700 border-slate-200';

  const seatStatus = soldOut ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
      Sold out
    </span>
  ) : event.seatsAvailable <= 10 ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
      Only {event.seatsAvailable} left
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
      {event.seatsAvailable} seats available
    </span>
  );

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
            {event.eventCode}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-bold tracking-tight text-slate-900">
          {event.name}
        </h2>

        <dl className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd>{formatEventDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd>{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd>{seatStatus}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Ticket price</p>
            <p className="text-xl font-bold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <button
            type="button"
            disabled={bookDisabled}
            onClick={() => onBook(event)}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {past ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}
          </button>
        </div>

        {isAdmin && (
          <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-3">
            {onAddSeats && (
              <button
                type="button"
                onClick={() => onAddSeats(event)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
              >
                <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Seats</span>
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(event)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
