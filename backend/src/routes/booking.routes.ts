import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { PrismaBookingRepository } from '../repositories/booking.repository';
import { PrismaEventRepository } from '../repositories/event.repository';
import { BookingService } from '../services/booking.service';

export function createBookingRouter(): Router {
  const router = Router();
  const bookingRepository = new PrismaBookingRepository();
  const eventRepository = new PrismaEventRepository();
  const bookingService = new BookingService(bookingRepository, eventRepository);
  const bookingController = new BookingController(bookingService);

  router.use(requireAuth);

  router.get('/me', bookingController.myBookings);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}
