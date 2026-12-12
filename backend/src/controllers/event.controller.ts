import type { NextFunction, Request, Response } from 'express';
import { EventService } from '../services/event.service';
import {
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = createEventSchema.parse(req.body);
      const event = await this.eventService.createEvent(payload);
      res.status(201).json(event);
    } catch (err) {
      next(err);
    }
  };

  listUpcoming = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const events = await this.eventService.listUpcomingEvents();
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  };

  search = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const query = searchEventsQuerySchema.parse(req.query);
      const events = await this.eventService.searchEvents(query);
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  };

  update = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const payload = updateEventSchema.parse(req.body);
      const event = await this.eventService.updateEvent(
        String(req.params.id),
        payload
      );
      res.status(200).json(event);
    } catch (err) {
      next(err);
    }
  };

  remove = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      await this.eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  };
}
