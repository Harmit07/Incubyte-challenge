import type { Role } from '@prisma/client';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export interface JwtUserPayload {
  userId: string;
  email: string;
  role: Role;
}

/**
 * Signs a JWT containing the authenticated user's identity and role.
 */
export function signToken(payload: JwtUserPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

/**
 * Verifies a JWT and validates that the expected user claims are present.
 */
export function verifyToken(token: string): JwtUserPayload {
  const decoded = jwt.verify(token, env.jwtSecret);
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.userId !== 'string' ||
    typeof decoded.email !== 'string' ||
    (decoded.role !== 'USER' && decoded.role !== 'ADMIN')
  ) {
    throw new Error('Malformed token payload');
  }

  return {
    userId: decoded.userId,
    email: decoded.email,
    role: decoded.role,
  };
}
