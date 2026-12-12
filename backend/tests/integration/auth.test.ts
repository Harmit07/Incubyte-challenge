import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';

describe('Auth API (Integration)', () => {
  const app = createApp();

  describe('POST /api/auth/register', () => {
    it('registers a new standard USER, stores hashed password in SQLite, and returns JWT', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.user).toMatchObject({
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'USER',
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');
      expect(response.body.token).toBeTypeOf('string');

      const dbUser = await prisma.user.findUnique({
        where: { email: 'jane@example.com' },
      });
      expect(dbUser).not.toBeNull();
      expect(dbUser?.passwordHash).not.toBe('Password123!');
    });

    it('always creates a standard USER even if role ADMIN is sent in body', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('USER');
    });

    it('rejects duplicate email registration with 409 Conflict (case-insensitive)', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123!',
      });

      const duplicate = await request(app).post('/api/auth/register').send({
        name: 'Jane Duplicate',
        email: 'JANE@example.com',
        password: 'Password123!',
      });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toBeDefined();
    });

    it('rejects invalid input payload with 400 Bad Request', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user with valid credentials and returns JWT', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'John Smith',
        email: 'john@example.com',
        password: 'StrongPassword1!',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'john@example.com',
        password: 'StrongPassword1!',
      });

      expect(response.status).toBe(200);
      expect(response.body.user).toMatchObject({
        name: 'John Smith',
        email: 'john@example.com',
        role: 'USER',
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');
      expect(response.body.token).toBeTypeOf('string');
    });

    it('rejects incorrect password with 401 Unauthorized', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'John Smith',
        email: 'john@example.com',
        password: 'StrongPassword1!',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'john@example.com',
        password: 'WrongPassword!',
      });

      expect(response.status).toBe(401);
      expect(response.body.error).toBeDefined();
    });

    it('rejects non-existent email with 401 Unauthorized', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'StrongPassword1!',
      });

      expect(response.status).toBe(401);
      expect(response.body.error).toBeDefined();
    });

    it('rejects malformed login request with 400 Bad Request', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'bad-email',
        password: '',
      });

      expect(response.status).toBe(400);
    });
  });
});
