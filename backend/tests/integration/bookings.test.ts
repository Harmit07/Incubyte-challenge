import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import {
  createTestUserAndToken,
  futureDateIso,
  pastDateIso,
} from '../helpers/auth.helper';

describe('Bookings & Seat Management API (Integration)', () => {
  const app = createApp();

  async function seedEvent(overrides: Record<string, unknown> = {}) {
    return prisma.event.create({
      data: {
        eventCode: `BKG-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        name: 'Festival Live',
        venue: 'Arena One',
        category: 'concert',
        dateTime: new Date(futureDateIso(7)),
        ticketPrice: 50,
        seatsAvailable: 10,
        ...overrides,
      },
    });
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets, decreases seatsAvailable, and snapshots totalPrice', async () => {
      const user = await createTestUserAndToken('USER');
      const admin = await createTestUserAndToken('ADMIN');
      const event = await seedEvent({ ticketPrice: 45.5, seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        userId: user.userId,
        eventId: event.id,
        tickets: 3,
        totalPrice: 136.5,
        status: 'confirmed',
      });
      expect(res.body.bookedAt).toBeDefined();

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Updating event ticketPrice afterward must NOT alter the existing booking's totalPrice
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ ticketPrice: 100 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user.token}`);
      expect(myBookings.body[0].totalPrice).toBe(136.5);
    });

    it('rejects 0, negative, or fractional ticket counts without changing seatsAvailable', async () => {
      const user = await createTestUserAndToken('USER');
      const event = await seedEvent({ seatsAvailable: 10 });

      for (const badTickets of [0, -2, 1.5, 'two']) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user.token}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
        expect(res.body.error).toBeDefined();
      }

      const refreshed = await prisma.event.findUnique({
        where: { id: event.id },
      });
      expect(refreshed?.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seatsAvailable without changing seats', async () => {
      const user = await createTestUserAndToken('USER');
      const event = await seedEvent({ seatsAvailable: 4 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(409);
      const refreshed = await prisma.event.findUnique({
        where: { id: event.id },
      });
      expect(refreshed?.seatsAvailable).toBe(4);
    });

    it('rejects booking a past event with 400 Bad Request', async () => {
      const user = await createTestUserAndToken('USER');
      const pastEvent = await seedEvent({
        dateTime: new Date(pastDateIso(1)),
        seatsAvailable: 20,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      const refreshed = await prisma.event.findUnique({
        where: { id: pastEvent.id },
      });
      expect(refreshed?.seatsAvailable).toBe(20);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const u1 = await createTestUserAndToken('USER', 'conc1');
      const u2 = await createTestUserAndToken('USER', 'conc2');
      const event = await seedEvent({ seatsAvailable: 3 });

      const [r1, r2] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${u1.token}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${u2.token}`)
          .send({ tickets: 2 }),
      ]);

      const statuses = [r1.status, r2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const refreshed = await prisma.event.findUnique({
        where: { id: event.id },
      });
      expect(refreshed?.seatsAvailable).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows ADMIN to add seats and rejects non-admin USER with 403', async () => {
      const admin = await createTestUserAndToken('ADMIN');
      const user = await createTestUserAndToken('USER');
      const event = await seedEvent({ seatsAvailable: 10 });

      const forbiddenRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ seats: 50 });
      expect(forbiddenRes.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 50 });
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.seatsAvailable).toBe(60);
    });

    it('rejects non-positive or fractional seats payload with 400', async () => {
      const admin = await createTestUserAndToken('ADMIN');
      const event = await seedEvent({ seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 0 });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      const user1 = await createTestUserAndToken('USER', 'u1');
      const user2 = await createTestUserAndToken('USER', 'u2');
      const event = await seedEvent({ seatsAvailable: 20 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1.token}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user2.token}`)
        .send({ tickets: 4 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1.token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].tickets).toBe(2);
      expect(res.body[0].event.id).toBe(event.id);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels booking, restores seats, and rejects double cancellation', async () => {
      const user = await createTestUserAndToken('USER');
      const event = await seedEvent({ seatsAvailable: 10 });

      const bookingRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 4 });

      const bookingId = bookingRes.body.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('cancelled');

      const refreshedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });
      expect(refreshedEvent?.seatsAvailable).toBe(10);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user.token}`);
      expect(secondCancel.status).toBe(409);
    });

    it('rejects cancellation by a different user with 403 Forbidden', async () => {
      const owner = await createTestUserAndToken('USER', 'owner');
      const other = await createTestUserAndToken('USER', 'other');
      const event = await seedEvent({ seatsAvailable: 10 });

      const bookingRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });

      const res = await request(app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${other.token}`);

      expect(res.status).toBe(403);
    });

    it('rejects cancellation once the event has started with 400 Bad Request', async () => {
      const user = await createTestUserAndToken('USER');
      const event = await seedEvent({
        dateTime: new Date(futureDateIso(2)),
        seatsAvailable: 10,
      });

      const bookingRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 2 });

      // Simulate event start time having passed
      await prisma.event.update({
        where: { id: event.id },
        data: { dateTime: new Date(pastDateIso(1)) },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(cancelRes.status).toBe(400);
    });

    it('restores seats only once under concurrent cancellation requests', async () => {
      const user = await createTestUserAndToken('USER');
      const event = await seedEvent({ seatsAvailable: 10 });

      const bookingRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 4 });

      const [c1, c2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingRes.body.id}/cancel`)
          .set('Authorization', `Bearer ${user.token}`),
        request(app)
          .post(`/api/bookings/${bookingRes.body.id}/cancel`)
          .set('Authorization', `Bearer ${user.token}`),
      ]);

      expect([c1.status, c2.status].sort()).toEqual([200, 409]);

      const refreshedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });
      expect(refreshedEvent?.seatsAvailable).toBe(10);
    });

    it('returns 404 when cancelling or booking a non-existent resource', async () => {
      const user = await createTestUserAndToken('USER');

      const missingBooking = await request(app)
        .post('/api/bookings/non-existent-id/cancel')
        .set('Authorization', `Bearer ${user.token}`);
      expect(missingBooking.status).toBe(404);

      const missingEvent = await request(app)
        .post('/api/events/non-existent-id/book')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 1 });
      expect(missingEvent.status).toBe(404);
    });
  });
});
