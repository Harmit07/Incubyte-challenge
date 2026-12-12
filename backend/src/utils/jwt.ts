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
 * Verifies a JWT and returns the decoded user payload.
 */
export function verifyToken(token: string): JwtUserPayload {
  const decoded = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
  return {
    userId: String(decoded.userId),
    email: String(decoded.email),
    role: decoded.role as Role,
  };
}
