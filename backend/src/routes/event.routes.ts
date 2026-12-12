import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { PrismaEventRepository } from '../repositories/event.repository';
import { EventService } from '../services/event.service';

export function createEventRouter(): Router {
  const router = Router();
  const eventRepository = new PrismaEventRepository();
  const eventService = new EventService(eventRepository);
  const eventController = new EventController(eventService);

  router.use(requireAuth);

  router.get('/', eventController.listUpcoming);
  router.get('/search', eventController.search);
  router.post('/', requireRole('ADMIN'), eventController.create);
  router.put('/:id', requireRole('ADMIN'), eventController.update);
  router.delete('/:id', requireRole('ADMIN'), eventController.remove);

  return router;
}
