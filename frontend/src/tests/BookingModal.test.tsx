import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { BookingModal } from '../components/BookingModal';
import type { EventItem } from '../types/api';

describe('BookingModal', () => {
  const sampleEvent: EventItem = {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Midnight Concert',
    venue: 'Starlight Hall',
    category: 'concert',
    dateTime: new Date(Date.now() + 86_400_000).toISOString(),
    ticketPrice: 40,
    seatsAvailable: 5,
  };

  it('updates live total price and submits ticket count', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <BookingModal event={sampleEvent} onClose={onClose} onConfirm={onConfirm} />
    );

    const input = screen.getByLabelText(/number of tickets/i);
    await user.clear(input);
    await user.type(input, '3');

    expect(screen.getByText('$120.00')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /confirm booking \(\$120\.00\)/i })
    );

    expect(onConfirm).toHaveBeenCalledWith('evt-1', 3);
    expect(onClose).toHaveBeenCalled();
  });
});
