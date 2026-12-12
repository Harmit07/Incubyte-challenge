import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createTestUserAndToken,
  futureDateIso,
  pastDateIso,
} from '../helpers/auth.helper';

describe('Events API (Integration)', () => {
  const app = createApp();

  const buildEventPayload = (overrides: Record<string, unknown> = {}) => ({
    eventCode: `EVT-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    name: 'Indie Rock Night',
    venue: 'Blue Note Arena',
    category: 'concert',
    dateTime: futureDateIso(10),
    ticketPrice: 45,
    seatsAvailable: 100,
    ...overrides,
  });

  describe('Authentication & Admin RBAC', () => {
    it('rejects unauthenticated requests to GET /api/events with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('rejects non-admin USER creating an event with 403 Forbidden', async () => {
      const { token } = await createTestUserAndToken('USER');

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(buildEventPayload());

      expect(res.status).toBe(403);
    });

    it('rejects non-admin USER updating or deleting an event with 403 Forbidden', async () => {
      const admin = await createTestUserAndToken('ADMIN');
      const user = await createTestUserAndToken('USER');

      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send(buildEventPayload());

      const eventId = created.body.id;

      const putRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ name: 'Hijacked' });
      expect(putRes.status).toBe(403);

      const delRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${user.token}`);
      expect(delRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows ADMIN to create an event and persists it to SQLite', async () => {
      const { token } = await createTestUserAndToken('ADMIN');
      const payload = buildEventPayload({ eventCode: 'CON-2027-01' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventCode: 'CON-2027-01',
        name: payload.name,
        venue: payload.venue,
        category: payload.category,
        ticketPrice: 45,
        seatsAvailable: 100,
      });
      expect(res.body.id).toBeTypeOf('string');
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      const { token } = await createTestUserAndToken('ADMIN');
      const payload = buildEventPayload({ eventCode: 'DUP-CODE-1' });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(buildEventPayload({ eventCode: 'DUP-CODE-1', name: 'Other Event' }));

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toBeDefined();
    });

    it('rejects invalid event data (negative price or non-integer seats) with 400', async () => {
      const { token } = await createTestUserAndToken('ADMIN');

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(
          buildEventPayload({
            ticketPrice: -10,
            seatsAvailable: 12.5,
          })
        );

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events ordered by dateTime ascending', async () => {
      const { token } = await createTestUserAndToken('USER');

      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-01',
            name: 'Past Event',
            venue: 'Old Hall',
            category: 'concert',
            dateTime: new Date(pastDateIso(3)),
            ticketPrice: 20,
            seatsAvailable: 10,
          },
          {
            eventCode: 'FUT-02',
            name: 'Later Event',
            venue: 'Main Stage',
            category: 'sports',
            dateTime: new Date(futureDateIso(20)),
            ticketPrice: 70,
            seatsAvailable: 50,
          },
          {
            eventCode: 'FUT-01',
            name: 'Sooner Event',
            venue: 'City Theatre',
            category: 'theatre',
            dateTime: new Date(futureDateIso(5)),
            ticketPrice: 40,
            seatsAvailable: 30,
          },
        ],
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'FUT-01',
        'FUT-02',
      ]);
    });
  });

  describe('GET /api/events/search', () => {
    it('filters events by name, venue, category, date range, and price range', async () => {
      const { token } = await createTestUserAndToken('USER');

      await prisma.event.createMany({
        data: [
          {
            eventCode: 'SRCH-1',
            name: 'Jazz Fusion Live',
            venue: 'Symphony Hall',
            category: 'concert',
            dateTime: new Date(futureDateIso(5)),
            ticketPrice: 50,
            seatsAvailable: 40,
          },
          {
            eventCode: 'SRCH-2',
            name: 'AI Builders Conference',
            venue: 'Tech Convention Center',
            category: 'conference',
            dateTime: new Date(futureDateIso(15)),
            ticketPrice: 150,
            seatsAvailable: 200,
          },
          {
            eventCode: 'SRCH-3',
            name: 'Chamber Theatre Night',
            venue: 'Symphony Hall',
            category: 'theatre',
            dateTime: new Date(futureDateIso(30)),
            ticketPrice: 80,
            seatsAvailable: 60,
          },
        ],
      });

      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${token}`);
      expect(byName.status).toBe(200);
      expect(byName.body).toHaveLength(1);
      expect(byName.body[0].eventCode).toBe('SRCH-1');

      const byVenue = await request(app)
        .get('/api/events/search?venue=Symphony')
        .set('Authorization', `Bearer ${token}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body).toHaveLength(2);

      const byCategory = await request(app)
        .get('/api/events/search?category=concert')
        .set('Authorization', `Bearer ${token}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body).toHaveLength(1);
      expect(byCategory.body[0].eventCode).toBe('SRCH-1');

      const byPriceRange = await request(app)
        .get('/api/events/search?minPrice=60&maxPrice=120')
        .set('Authorization', `Bearer ${token}`);
      expect(byPriceRange.status).toBe(200);
      expect(byPriceRange.body).toHaveLength(1);
      expect(byPriceRange.body[0].eventCode).toBe('SRCH-3');

      const byDateRange = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(
            futureDateIso(10)
          )}&endDate=${encodeURIComponent(futureDateIso(20))}`
        )
        .set('Authorization', `Bearer ${token}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body).toHaveLength(1);
      expect(byDateRange.body[0].eventCode).toBe('SRCH-2');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows ADMIN to update event details and rejects conflicting eventCode', async () => {
      const { token } = await createTestUserAndToken('ADMIN');

      const e1 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(buildEventPayload({ eventCode: 'UPD-1', name: 'Event One' }));

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(buildEventPayload({ eventCode: 'UPD-2', name: 'Event Two' }));

      const conflictRes = await request(app)
        .put(`/api/events/${e1.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ eventCode: 'UPD-2' });
      expect(conflictRes.status).toBe(409);

      const updateRes = await request(app)
        .put(`/api/events/${e1.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ eventCode: 'UPD-1', name: 'Event One Updated', ticketPrice: 65 });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.name).toBe('Event One Updated');
      expect(updateRes.body.ticketPrice).toBe(65);
    });

    it('allows ADMIN to delete an event and returns 404 when missing', async () => {
      const { token } = await createTestUserAndToken('ADMIN');

      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(buildEventPayload({ eventCode: 'DEL-1' }));

      const delRes = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(delRes.status).toBe(200);

      const secondDel = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(secondDel.status).toBe(404);
    });
  });
});
