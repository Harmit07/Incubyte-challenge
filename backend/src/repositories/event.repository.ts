import type { Event, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import type {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';

export type EventRecord = Event;

export interface IEventRepository {
  create(data: CreateEventInput): Promise<EventRecord>;
  findById(id: string): Promise<EventRecord | null>;
  findByEventCode(eventCode: string): Promise<EventRecord | null>;
  findUpcoming(now?: Date): Promise<EventRecord[]>;
  search(query: SearchEventsQuery): Promise<EventRecord[]>;
  update(id: string, data: UpdateEventInput): Promise<EventRecord>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<EventRecord>;
}

function buildSearchWhere(query: SearchEventsQuery): Prisma.EventWhereInput {
  const where: Prisma.EventWhereInput = {};

  if (query.name) {
    where.name = { contains: query.name };
  }

  if (query.venue) {
    where.venue = { contains: query.venue };
  }

  if (query.startDate || query.endDate) {
    where.dateTime = {
      ...(query.startDate ? { gte: query.startDate } : {}),
      ...(query.endDate ? { lte: query.endDate } : {}),
    };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.ticketPrice = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
    };
  }

  return where;
}

/**
 * Prisma-backed repository for Event persistence and search queries.
 */
export class PrismaEventRepository implements IEventRepository {
  async create(data: CreateEventInput): Promise<EventRecord> {
    return prisma.event.create({ data });
  }

  async findById(id: string): Promise<EventRecord | null> {
    return prisma.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  }

  async findUpcoming(now: Date = new Date()): Promise<EventRecord[]> {
    return prisma.event.findMany({
      where: {
        dateTime: { gt: now },
      },
      orderBy: { dateTime: 'asc' },
    });
  }

  async search(query: SearchEventsQuery): Promise<EventRecord[]> {
    const events = await prisma.event.findMany({
      where: buildSearchWhere(query),
      orderBy: { dateTime: 'asc' },
    });

    if (query.category) {
      const targetCategory = query.category.trim().toLowerCase();
      return events.filter(
        (event) => event.category.toLowerCase() === targetCategory
      );
    }

    return events;
  }

  async update(id: string, data: UpdateEventInput): Promise<EventRecord> {
    return prisma.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    return prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
  }
}
