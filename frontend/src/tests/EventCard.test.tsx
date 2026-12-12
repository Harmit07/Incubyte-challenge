import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { EventCard } from '../components/EventCard';
import type { EventItem } from '../types/api';

describe('EventCard', () => {
  const baseEvent: EventItem = {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Indie Soundwave',
    venue: 'Horizon Arena',
    category: 'concert',
    dateTime: new Date(Date.now() + 5 * 86_400_000).toISOString(),
    ticketPrice: 55,
    seatsAvailable: 25,
  };

  it('renders event details and enables Book button for upcoming available events', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();

    render(<EventCard event={baseEvent} isAdmin={false} onBook={onBook} />);

    expect(screen.getByText('Indie Soundwave')).toBeInTheDocument();
    expect(screen.getByText('CON-101')).toBeInTheDocument();
    expect(screen.getByText('25 seats available')).toBeInTheDocument();

    const bookButton = screen.getByRole('button', { name: /^book$/i });
    expect(bookButton).toBeEnabled();
    await user.click(bookButton);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables Book button when event is sold out', () => {
    render(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        isAdmin={false}
        onBook={vi.fn()}
      />
    );

    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    render(
      <EventCard
        event={{
          ...baseEvent,
          dateTime: new Date(Date.now() - 3_600_000).toISOString(),
        }}
        isAdmin={false}
        onBook={vi.fn()}
      />
    );

    const button = screen.getByRole('button', { name: /event started/i });
    expect(button).toBeDisabled();
  });

  it('shows Admin actions only when isAdmin is true', () => {
    const { rerender } = render(
      <EventCard event={baseEvent} isAdmin={false} onBook={vi.fn()} />
    );
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();

    rerender(
      <EventCard
        event={baseEvent}
        isAdmin={true}
        onBook={vi.fn()}
        onEdit={vi.fn()}
        onAddSeats={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
  });
});
