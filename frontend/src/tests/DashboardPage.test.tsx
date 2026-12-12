import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { eventsApi } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { DashboardPage } from '../pages/DashboardPage';
import type { EventItem } from '../types/api';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>(
    '../api/client'
  );
  return {
    ...actual,
    eventsApi: {
      listUpcoming: vi.fn(),
      search: vi.fn(),
      book: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      addSeats: vi.fn(),
    },
  };
});

describe('DashboardPage', () => {
  const sampleEvents: EventItem[] = [
    {
      id: 'e-1',
      eventCode: 'CON-101',
      name: 'Synth Night',
      venue: 'Neon Hall',
      category: 'concert',
      dateTime: new Date(Date.now() + 3 * 86_400_000).toISOString(),
      ticketPrice: 50,
      seatsAvailable: 20,
    },
    {
      id: 'e-2',
      eventCode: 'CNF-202',
      name: 'Cloud Summit',
      venue: 'Metro Center',
      category: 'conference',
      dateTime: new Date(Date.now() + 8 * 86_400_000).toISOString(),
      ticketPrice: 120,
      seatsAvailable: 0,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('stagepass_token', 'fake-token');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({
        id: 'u-1',
        name: 'Demo User',
        email: 'user@stagepass.dev',
        role: 'USER',
      })
    );
  });

  it('loads upcoming events, filters via search, and completes a booking', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.listUpcoming).mockResolvedValue(sampleEvents);
    vi.mocked(eventsApi.search).mockResolvedValue([sampleEvents[0]]);
    vi.mocked(eventsApi.book).mockResolvedValue({
      id: 'b-1',
      userId: 'u-1',
      eventId: 'e-1',
      tickets: 2,
      totalPrice: 100,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
      event: sampleEvents[0],
    });

    render(
      <AuthProvider>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Synth Night')).toBeInTheDocument();
      expect(screen.getByText('Cloud Summit')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/event name/i), 'Synth');
    await user.click(screen.getByRole('button', { name: /^search$/i }));

    await waitFor(() => {
      expect(eventsApi.search).toHaveBeenCalled();
      expect(screen.queryByText('Cloud Summit')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^book$/i }));
    const ticketsInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(ticketsInput);
    await user.type(ticketsInput, '2');
    await user.click(
      screen.getByRole('button', { name: /confirm booking \(\$100\.00\)/i })
    );

    await waitFor(() => {
      expect(eventsApi.book).toHaveBeenCalledWith('e-1', 2);
      expect(
        screen.getByText(/successfully booked 2 ticket\(s\)!/i)
      ).toBeInTheDocument();
    });
  });
});
