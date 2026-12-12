import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/app-error';
import { BookingService } from '../services/booking.service';
import {
  addSeatsSchema,
  bookTicketsSchema,
} from '../validators/booking.validator';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user.userId;
}

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { tickets } = bookTicketsSchema.parse(req.body);
      const booking = await this.bookingService.bookTickets(
        userId,
        String(req.params.id),
        tickets
      );
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  };

  addSeats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { seats } = addSeatsSchema.parse(req.body);
      const updatedEvent = await this.bookingService.addSeats(
        String(req.params.id),
        seats
      );
      res.status(200).json(updatedEvent);
    } catch (err) {
      next(err);
    }
  };

  myBookings = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const bookings = await this.bookingService.getUserBookings(userId);
      res.status(200).json(bookings);
    } catch (err) {
      next(err);
    }
  };

  cancel = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const cancelled = await this.bookingService.cancelBooking(
        userId,
        String(req.params.id)
      );
      res.status(200).json(cancelled);
    } catch (err) {
      next(err);
    }
  };
}
