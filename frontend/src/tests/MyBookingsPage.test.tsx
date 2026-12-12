import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { bookingsApi } from '../api/client';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import type { BookingItem } from '../types/api';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>(
    '../api/client'
  );
  return {
    ...actual,
    bookingsApi: {
      getMyBookings: vi.fn(),
      cancel: vi.fn(),
    },
  };
});

describe('MyBookingsPage', () => {
  const futureDate = new Date(Date.now() + 5 * 86_400_000).toISOString();
  const pastDate = new Date(Date.now() - 86_400_000).toISOString();

  const mockBookings: BookingItem[] = [
    {
      id: 'b-1',
      userId: 'u-1',
      eventId: 'e-1',
      tickets: 2,
      totalPrice: 120,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
      event: {
        id: 'e-1',
        eventCode: 'CON-1',
        name: 'Future Rock Show',
        venue: 'Main Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 60,
        seatsAvailable: 10,
      },
    },
    {
      id: 'b-2',
      userId: 'u-1',
      eventId: 'e-2',
      tickets: 1,
      totalPrice: 50,
      status: 'cancelled',
      bookedAt: new Date().toISOString(),
      event: {
        id: 'e-2',
        eventCode: 'THT-2',
        name: 'Already Cancelled Play',
        venue: 'City Theatre',
        category: 'theatre',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 15,
      },
    },
    {
      id: 'b-3',
      userId: 'u-1',
      eventId: 'e-3',
      tickets: 1,
      totalPrice: 80,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
      event: {
        id: 'e-3',
        eventCode: 'SPT-3',
        name: 'Past Match',
        venue: 'Old Stadium',
        category: 'sports',
        dateTime: pastDate,
        ticketPrice: 80,
        seatsAvailable: 5,
      },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows Cancel button only for confirmed upcoming bookings and calls cancel API', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.getMyBookings).mockResolvedValue(mockBookings);
    vi.mocked(bookingsApi.cancel).mockResolvedValue({
      ...mockBookings[0],
      status: 'cancelled',
    });

    render(
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Future Rock Show')).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole('button', {
      name: /cancel booking/i,
    });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(bookingsApi.cancel).toHaveBeenCalledWith('b-1');
  });
});
