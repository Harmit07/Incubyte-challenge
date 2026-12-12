import { prisma } from '../../src/config/prisma';
import { signToken } from '../../src/utils/jwt';
import { hashPassword } from '../../src/utils/password';

export async function createTestUserAndToken(
  role: 'USER' | 'ADMIN' = 'USER',
  emailPrefix = role.toLowerCase()
): Promise<{ userId: string; email: string; token: string }> {
  const uniqueEmail = `${emailPrefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 7)}@example.com`;
  const passwordHash = await hashPassword('TestPassword123!');

  const user = await prisma.user.create({
    data: {
      name: `Test ${role}`,
      email: uniqueEmail,
      passwordHash,
      role,
    },
  });

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return { userId: user.id, email: user.email, token };
}

export function futureDateIso(daysAhead = 7): string {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

export function pastDateIso(daysAgo = 2): string {
  const date = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return date.toISOString();
}
