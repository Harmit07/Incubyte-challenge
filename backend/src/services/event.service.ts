import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../errors/app-error';
import type {
  EventRecord,
  IEventRepository,
} from '../repositories/event.repository';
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
    const existing = await this.eventRepository.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(
        `Event code '${input.eventCode}' is already in use`
      );
    }

    return this.eventRepository.create({
      ...input,
      ticketPrice: this.roundCurrency(input.ticketPrice),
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
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.eventCode && input.eventCode !== existing.eventCode) {
      const codeOwner = await this.eventRepository.findByEventCode(
        input.eventCode
      );
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(
          `Event code '${input.eventCode}' is already in use`
        );
      }
    }

    const payload: UpdateEventInput = {
      ...input,
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: this.roundCurrency(input.ticketPrice) }
        : {}),
    };

    return this.eventRepository.update(id, payload);
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    await this.eventRepository.delete(id);
  }

  private roundCurrency(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
