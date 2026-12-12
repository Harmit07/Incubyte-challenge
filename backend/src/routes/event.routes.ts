import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { EventController } from '../controllers/event.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { PrismaBookingRepository } from '../repositories/booking.repository';
import { PrismaEventRepository } from '../repositories/event.repository';
import { BookingService } from '../services/booking.service';
import { EventService } from '../services/event.service';

export function createEventRouter(): Router {
  const router = Router();
  const eventRepository = new PrismaEventRepository();
  const bookingRepository = new PrismaBookingRepository();
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(bookingRepository, eventRepository);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  router.use(requireAuth);

  router.get('/', eventController.listUpcoming);
  router.get('/search', eventController.search);
  router.post('/', requireRole('ADMIN'), eventController.create);
  router.put('/:id', requireRole('ADMIN'), eventController.update);
  router.delete('/:id', requireRole('ADMIN'), eventController.remove);
  router.post('/:id/book', bookingController.book);
  router.post('/:id/add-seats', requireRole('ADMIN'), bookingController.addSeats);

  return router;
}
