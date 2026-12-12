import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BookingService } from '../../src/services/booking.service';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../src/errors/app-error';
import type {
  BookingWithEventRecord,
  IBookingRepository,
} from '../../src/repositories/booking.repository';
import type {
  EventRecord,
  IEventRepository,
} from '../../src/repositories/event.repository';

describe('BookingService (Unit)', () => {
  let bookingRepo: IBookingRepository;
  let eventRepo: IEventRepository;
  let bookingService: BookingService;

  const futureEvent: EventRecord = {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Synth Night',
    venue: 'Neon Hall',
    category: 'concert',
    dateTime: new Date(Date.now() + 86_400_000),
    ticketPrice: 49.99,
    seatsAvailable: 10,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const pastEvent: EventRecord = {
    ...futureEvent,
    id: 'evt-past',
    dateTime: new Date(Date.now() - 86_400_000),
  };

  const sampleBooking: BookingWithEventRecord = {
    id: 'bkg-1',
    userId: 'user-1',
    eventId: 'evt-1',
    tickets: 2,
    totalPrice: 99.98,
    status: 'confirmed',
    bookedAt: new Date(),
    updatedAt: new Date(),
    event: futureEvent,
  };

  beforeEach(() => {
    bookingRepo = {
      createBookingTransaction: vi.fn(),
      findByUserId: vi.fn(),
      findByIdWithEvent: vi.fn(),
      cancelBookingTransaction: vi.fn(),
    };
    eventRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findByEventCode: vi.fn(),
      findUpcoming: vi.fn(),
      search: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      addSeats: vi.fn(),
    };
    bookingService = new BookingService(bookingRepo, eventRepo);
  });

  it('books tickets for an upcoming event and computes rounded totalPrice', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(futureEvent);
    vi.mocked(bookingRepo.createBookingTransaction).mockResolvedValue(
      sampleBooking
    );

    const result = await bookingService.bookTickets('user-1', 'evt-1', 2);

    expect(bookingRepo.createBookingTransaction).toHaveBeenCalledWith({
      userId: 'user-1',
      eventId: 'evt-1',
      tickets: 2,
      totalPrice: 99.98,
    });
    expect(result).toEqual(sampleBooking);
  });

  it('throws NotFoundError when booking a non-existent event', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(null);

    await expect(
      bookingService.bookTickets('user-1', 'missing-evt', 2)
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('throws BadRequestError when booking a past event', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(pastEvent);

    await expect(
      bookingService.bookTickets('user-1', 'evt-past', 2)
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  it('throws ConflictError when requested tickets exceed seatsAvailable', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue({
      ...futureEvent,
      seatsAvailable: 1,
    });

    await expect(
      bookingService.bookTickets('user-1', 'evt-1', 3)
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('throws ForbiddenError when another user attempts to cancel a booking', async () => {
    vi.mocked(bookingRepo.findByIdWithEvent).mockResolvedValue(sampleBooking);

    await expect(
      bookingService.cancelBooking('other-user', 'bkg-1')
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('throws ConflictError when cancelling an already cancelled booking', async () => {
    vi.mocked(bookingRepo.findByIdWithEvent).mockResolvedValue({
      ...sampleBooking,
      status: 'cancelled',
    });

    await expect(
      bookingService.cancelBooking('user-1', 'bkg-1')
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('throws BadRequestError when cancelling after the event has started', async () => {
    vi.mocked(bookingRepo.findByIdWithEvent).mockResolvedValue({
      ...sampleBooking,
      event: pastEvent,
    });

    await expect(
      bookingService.cancelBooking('user-1', 'bkg-1')
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  it('cancels a valid upcoming booking owned by the user', async () => {
    const cancelled = { ...sampleBooking, status: 'cancelled' as const };
    vi.mocked(bookingRepo.findByIdWithEvent).mockResolvedValue(sampleBooking);
    vi.mocked(bookingRepo.cancelBookingTransaction).mockResolvedValue(
      cancelled
    );

    const result = await bookingService.cancelBooking('user-1', 'bkg-1');

    expect(bookingRepo.cancelBookingTransaction).toHaveBeenCalledWith(
      'bkg-1',
      'evt-1',
      2
    );
    expect(result.status).toBe('cancelled');
  });

  it('adds seats to an existing event', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(futureEvent);
    vi.mocked(eventRepo.addSeats).mockResolvedValue({
      ...futureEvent,
      seatsAvailable: 60,
    });

    const updated = await bookingService.addSeats('evt-1', 50);
    expect(updated.seatsAvailable).toBe(60);
  });
});
