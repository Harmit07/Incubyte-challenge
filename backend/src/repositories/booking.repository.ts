import type { Booking, Event } from '@prisma/client';
import { prisma } from '../config/prisma';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../errors/app-error';

export type BookingWithEventRecord = Booking & { event: Event };

export interface CreateBookingTransactionInput {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
}

export interface IBookingRepository {
  createBookingTransaction(
    input: CreateBookingTransactionInput
  ): Promise<BookingWithEventRecord>;
  findByUserId(userId: string): Promise<BookingWithEventRecord[]>;
  findByIdWithEvent(id: string): Promise<BookingWithEventRecord | null>;
  cancelBookingTransaction(
    bookingId: string,
    eventId: string,
    tickets: number
  ): Promise<BookingWithEventRecord>;
}

/**
 * Prisma-backed repository handling transactional bookings and cancellations.
 */
export class PrismaBookingRepository implements IBookingRepository {
  async createBookingTransaction(
    input: CreateBookingTransactionInput
  ): Promise<BookingWithEventRecord> {
    const now = new Date();

    return prisma.$transaction(async (tx) => {
      // Atomic conditional decrement guards against overselling under concurrent requests.
      const decremented = await tx.event.updateMany({
        where: {
          id: input.eventId,
          seatsAvailable: { gte: input.tickets },
          dateTime: { gt: now },
        },
        data: {
          seatsAvailable: { decrement: input.tickets },
        },
      });

      if (decremented.count === 0) {
        const event = await tx.event.findUnique({
          where: { id: input.eventId },
        });
        if (!event) {
          throw new NotFoundError('Event not found');
        }
        if (event.dateTime <= now) {
          throw new BadRequestError('Cannot book tickets for a past event');
        }
        throw new ConflictError(
          `Only ${event.seatsAvailable} seat(s) available for this event`
        );
      }

      return tx.booking.create({
        data: {
          userId: input.userId,
          eventId: input.eventId,
          tickets: input.tickets,
          totalPrice: input.totalPrice,
          status: 'confirmed',
        },
        include: { event: true },
      });
    });
  }

  async findByUserId(userId: string): Promise<BookingWithEventRecord[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async findByIdWithEvent(id: string): Promise<BookingWithEventRecord | null> {
    return prisma.booking.findUnique({
      where: { id },
      include: { event: true },
    });
  }

  async cancelBookingTransaction(
    bookingId: string,
    eventId: string,
    tickets: number
  ): Promise<BookingWithEventRecord> {
    return prisma.$transaction(async (tx) => {
      // Conditional update ensures a booking can never be cancelled and refunded twice concurrently.
      const updated = await tx.booking.updateMany({
        where: {
          id: bookingId,
          status: 'confirmed',
        },
        data: {
          status: 'cancelled',
        },
      });

      if (updated.count === 0) {
        throw new ConflictError('Booking has already been cancelled');
      }

      await tx.event.update({
        where: { id: eventId },
        data: {
          seatsAvailable: { increment: tickets },
        },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
    });
  }
}
