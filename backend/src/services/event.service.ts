import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../errors/app-error';
import type {
  EventRecord,
  IEventRepository,
} from '../repositories/event.repository';
import { roundCurrency } from '../utils/currency';
import type {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';

/**
 * Encapsulates business rules for event creation, lookup, search, updates, and deletion.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  async createEvent(input: CreateEventInput): Promise<EventRecord> {
    await this.assertUniqueEventCode(input.eventCode);

    return this.eventRepository.create({
      ...input,
      ticketPrice: roundCurrency(input.ticketPrice),
    });
  }

  async listUpcomingEvents(): Promise<EventRecord[]> {
    return this.eventRepository.findUpcoming(new Date());
  }

  async searchEvents(query: SearchEventsQuery): Promise<EventRecord[]> {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestError('minPrice cannot exceed maxPrice');
    }

    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      throw new BadRequestError('startDate cannot be after endDate');
    }

    return this.eventRepository.search(query);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventRecord> {
    const existing = await this.requireEventExists(id);

    if (input.eventCode && input.eventCode !== existing.eventCode) {
      await this.assertUniqueEventCode(input.eventCode, id);
    }

    const payload: UpdateEventInput = {
      ...input,
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: roundCurrency(input.ticketPrice) }
        : {}),
    };

    return this.eventRepository.update(id, payload);
  }

  async deleteEvent(id: string): Promise<void> {
    await this.requireEventExists(id);
    await this.eventRepository.delete(id);
  }

  private async requireEventExists(id: string): Promise<EventRecord> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }
    return existing;
  }

  private async assertUniqueEventCode(
    eventCode: string,
    excludeEventId?: string
  ): Promise<void> {
    const owner = await this.eventRepository.findByEventCode(eventCode);
    if (owner && owner.id !== excludeEventId) {
      throw new ConflictError(`Event code '${eventCode}' is already in use`);
    }
  }
}
