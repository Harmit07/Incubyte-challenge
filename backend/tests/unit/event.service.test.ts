import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventService } from '../../src/services/event.service';
import { ConflictError, NotFoundError } from '../../src/errors/app-error';
import type {
  EventRecord,
  IEventRepository,
} from '../../src/repositories/event.repository';

describe('EventService (Unit)', () => {
  let eventRepo: IEventRepository;
  let eventService: EventService;

  const sampleEvent: EventRecord = {
    id: 'evt-1',
    eventCode: 'CONF-2027-01',
    name: 'Tech Summit',
    venue: 'Grand Hall',
    category: 'conference',
    dateTime: new Date(Date.now() + 86_400_000),
    ticketPrice: 99.5,
    seatsAvailable: 120,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    eventRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findByEventCode: vi.fn(),
      findUpcoming: vi.fn(),
      search: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      addSeats: vi.fn(),
    };
    eventService = new EventService(eventRepo);
  });

  it('creates an event when eventCode is unique', async () => {
    vi.mocked(eventRepo.findByEventCode).mockResolvedValue(null);
    vi.mocked(eventRepo.create).mockResolvedValue(sampleEvent);

    const created = await eventService.createEvent({
      eventCode: 'CONF-2027-01',
      name: 'Tech Summit',
      venue: 'Grand Hall',
      category: 'conference',
      dateTime: sampleEvent.dateTime,
      ticketPrice: 99.5,
      seatsAvailable: 120,
    });

    expect(created).toEqual(sampleEvent);
    expect(eventRepo.create).toHaveBeenCalledTimes(1);
  });

  it('throws ConflictError when creating an event with an existing eventCode', async () => {
    vi.mocked(eventRepo.findByEventCode).mockResolvedValue(sampleEvent);

    await expect(
      eventService.createEvent({
        eventCode: 'CONF-2027-01',
        name: 'Duplicate Summit',
        venue: 'Hall B',
        category: 'conference',
        dateTime: sampleEvent.dateTime,
        ticketPrice: 50,
        seatsAvailable: 50,
      })
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('throws NotFoundError when updating a non-existent event', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(null);

    await expect(
      eventService.updateEvent('missing-id', { name: 'Updated' })
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('throws ConflictError when updating eventCode to one used by another event', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(sampleEvent);
    vi.mocked(eventRepo.findByEventCode).mockResolvedValue({
      ...sampleEvent,
      id: 'evt-2',
      eventCode: 'TAKEN-01',
    });

    await expect(
      eventService.updateEvent('evt-1', { eventCode: 'TAKEN-01' })
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('allows updating an event while keeping its own eventCode', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(sampleEvent);
    vi.mocked(eventRepo.findByEventCode).mockResolvedValue(sampleEvent);
    vi.mocked(eventRepo.update).mockResolvedValue({
      ...sampleEvent,
      name: 'Tech Summit Reloaded',
    });

    const updated = await eventService.updateEvent('evt-1', {
      eventCode: 'CONF-2027-01',
      name: 'Tech Summit Reloaded',
    });

    expect(updated.name).toBe('Tech Summit Reloaded');
    expect(eventRepo.update).toHaveBeenCalledTimes(1);
  });

  it('throws NotFoundError when deleting a non-existent event', async () => {
    vi.mocked(eventRepo.findById).mockResolvedValue(null);

    await expect(eventService.deleteEvent('missing-id')).rejects.toBeInstanceOf(
      NotFoundError
    );
  });

  it('throws BadRequestError when minPrice exceeds maxPrice in search', async () => {
    const { BadRequestError } = await import('../../src/errors/app-error');
    await expect(
      eventService.searchEvents({ minPrice: 200, maxPrice: 50 })
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  it('throws BadRequestError when startDate is after endDate in search', async () => {
    const { BadRequestError } = await import('../../src/errors/app-error');
    await expect(
      eventService.searchEvents({
        startDate: new Date('2027-05-10T00:00:00Z'),
        endDate: new Date('2027-05-01T00:00:00Z'),
      })
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
