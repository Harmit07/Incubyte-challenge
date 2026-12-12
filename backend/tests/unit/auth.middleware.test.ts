import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { requireAuth, requireRole } from '../../src/middleware/auth.middleware';
import { signToken } from '../../src/utils/jwt';
import { UnauthorizedError, ForbiddenError } from '../../src/errors/app-error';

function createMockRes(): Response {
  return {} as Response;
}

describe('Auth Middleware (Unit)', () => {
  it('calls next with UnauthorizedError when Authorization header is missing', () => {
    const req = { headers: {} } as Request;
    const next = vi.fn() as unknown as NextFunction;

    requireAuth(req, createMockRes(), next);

    const err = vi.mocked(next).mock.calls[0][0] as unknown;
    expect(err).toBeInstanceOf(UnauthorizedError);
  });

  it('calls next with UnauthorizedError when token is invalid', () => {
    const req = {
      headers: { authorization: 'Bearer invalid.jwt.token' },
    } as Request;
    const next = vi.fn() as unknown as NextFunction;

    requireAuth(req, createMockRes(), next);

    const err = vi.mocked(next).mock.calls[0][0] as unknown;
    expect(err).toBeInstanceOf(UnauthorizedError);
  });

  it('attaches user payload and calls next() for a valid JWT', () => {
    const token = signToken({
      userId: 'u-1',
      email: 'user@example.com',
      role: 'USER',
    });
    const req = {
      headers: { authorization: `Bearer ${token}` },
    } as Request;
    const next = vi.fn() as unknown as NextFunction;

    requireAuth(req, createMockRes(), next);

    expect(req.user).toEqual({
      userId: 'u-1',
      email: 'user@example.com',
      role: 'USER',
    });
    expect(next).toHaveBeenCalledWith();
  });

  it('requireRole rejects USER when ADMIN is required with ForbiddenError', () => {
    const req = {
      user: { userId: 'u-1', email: 'user@example.com', role: 'USER' },
    } as Request;
    const next = vi.fn() as unknown as NextFunction;

    requireRole('ADMIN')(req, createMockRes(), next);

    const err = vi.mocked(next).mock.calls[0][0] as unknown;
    expect(err).toBeInstanceOf(ForbiddenError);
  });

  it('requireRole allows ADMIN when ADMIN is required', () => {
    const req = {
      user: { userId: 'a-1', email: 'admin@example.com', role: 'ADMIN' },
    } as Request;
    const next = vi.fn() as unknown as NextFunction;

    requireRole('ADMIN')(req, createMockRes(), next);

    expect(next).toHaveBeenCalledWith();
  });
});
