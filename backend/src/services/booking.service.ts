import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors/app-error';
import type {
  BookingWithEventRecord,
  IBookingRepository,
} from '../repositories/booking.repository';
import type {
  EventRecord,
  IEventRepository,
} from '../repositories/event.repository';
import { roundCurrency } from '../utils/currency';

/**
 * Enforces business rules for ticket bookings, seat additions, and cancellations.
 */
export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number
  ): Promise<BookingWithEventRecord> {
    const event = await this.requireEvent(eventId);
    this.assertEventBookable(event, tickets);

    const totalPrice = roundCurrency(event.ticketPrice * tickets);

    return this.bookingRepository.createBookingTransaction({
      userId,
      eventId,
      tickets,
      totalPrice,
    });
  }

  async addSeats(eventId: string, seats: number): Promise<EventRecord> {
    await this.requireEvent(eventId);
    return this.eventRepository.addSeats(eventId, seats);
  }

  async getUserBookings(userId: string): Promise<BookingWithEventRecord[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(
    userId: string,
    bookingId: string
  ): Promise<BookingWithEventRecord> {
    const booking = await this.bookingRepository.findByIdWithEvent(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    this.assertCancellable(booking, userId);

    return this.bookingRepository.cancelBookingTransaction(
      booking.id,
      booking.eventId,
      booking.tickets
    );
  }

  private async requireEvent(eventId: string): Promise<EventRecord> {
    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  private assertEventBookable(event: EventRecord, tickets: number): void {
    if (event.dateTime <= new Date()) {
      throw new BadRequestError('Cannot book tickets for a past event');
    }

    if (tickets > event.seatsAvailable) {
      throw new ConflictError(
        `Only ${event.seatsAvailable} seat(s) available for this event`
      );
    }
  }

  private assertCancellable(
    booking: BookingWithEventRecord,
    userId: string
  ): void {
    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new ConflictError('Booking has already been cancelled');
    }

    if (booking.event.dateTime <= new Date()) {
      throw new BadRequestError(
        'Cannot cancel a booking after the event has started'
      );
    }
  }
}
