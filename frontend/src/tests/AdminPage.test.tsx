import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { eventsApi } from '../api/client';
import { AdminPage } from '../pages/AdminPage';
import type { EventItem } from '../types/api';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>(
    '../api/client'
  );
  return {
    ...actual,
    eventsApi: {
      listUpcoming: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      addSeats: vi.fn(),
    },
  };
});

describe('AdminPage', () => {
  const sampleEvent: EventItem = {
    id: 'e-1',
    eventCode: 'CON-101',
    name: 'Synth Night',
    venue: 'Neon Hall',
    category: 'concert',
    dateTime: new Date(Date.now() + 5 * 86_400_000).toISOString(),
    ticketPrice: 50,
    seatsAvailable: 40,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates an event, adds seats, and deletes an event', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.listUpcoming).mockResolvedValue([sampleEvent]);
    vi.mocked(eventsApi.create).mockResolvedValue(sampleEvent);
    vi.mocked(eventsApi.addSeats).mockResolvedValue({
      ...sampleEvent,
      seatsAvailable: 65,
    });
    vi.mocked(eventsApi.remove).mockResolvedValue({ message: 'Deleted' });

    render(
      <MemoryRouter>
        <AdminPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Synth Night')).toBeInTheDocument();
    });

    // Create new event flow
    await user.click(screen.getByRole('button', { name: /new event/i }));
    await user.type(screen.getByLabelText(/event code/i), 'NEW-99');
    await user.type(screen.getByLabelText(/event name/i), 'New Concert');
    await user.type(screen.getByLabelText(/venue/i), 'Main Hall');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(eventsApi.create).toHaveBeenCalledTimes(1);
    });

    // Add seats flow
    await user.click(screen.getByRole('button', { name: 'Add Seats' }));
    const seatsInput = screen.getByLabelText(/additional seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '25');
    await user.click(screen.getByRole('button', { name: 'Add seats' }));

    await waitFor(() => {
      expect(eventsApi.addSeats).toHaveBeenCalledWith('e-1', 25);
    });

    // Delete event flow
    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    await user.click(screen.getByRole('button', { name: /delete event/i }));

    await waitFor(() => {
      expect(eventsApi.remove).toHaveBeenCalledWith('e-1');
    });
  });
});
