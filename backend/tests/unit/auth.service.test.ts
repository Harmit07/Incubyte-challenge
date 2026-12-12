import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/auth.service';
import { ConflictError, UnauthorizedError } from '../../src/errors/app-error';
import type { IUserRepository, UserRecord } from '../../src/repositories/user.repository';

describe('AuthService (Unit)', () => {
  let userRepo: IUserRepository;
  let authService: AuthService;

  const mockUser: UserRecord = {
    id: 'user-123',
    name: 'Alice',
    email: 'alice@example.com',
    passwordHash: '$2b$10$hashedpasswordplaceholder',
    role: 'USER',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    userRepo = {
      findByEmail: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
    };
    authService = new AuthService(userRepo);
  });

  it('registers a new user with hashed password, standard USER role, and JWT', async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(null);
    vi.mocked(userRepo.create).mockImplementation(async (data) => ({
      ...mockUser,
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: 'USER',
    }));

    const result = await authService.register({
      name: 'Alice',
      email: '  Alice@Example.com ',
      password: 'Password123!',
    });

    expect(userRepo.findByEmail).toHaveBeenCalledWith('alice@example.com');
    const createdArg = vi.mocked(userRepo.create).mock.calls[0][0];
    expect(createdArg.passwordHash).not.toBe('Password123!');
    expect(createdArg.role).toBe('USER');
    expect(result.user).toEqual({
      id: 'user-123',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
    });
    expect(result.token).toBeTypeOf('string');
    expect(result.token.split('.')).toHaveLength(3);
  });

  it('throws ConflictError when registering an email that already exists', async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(mockUser);

    await expect(
      authService.register({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      })
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('throws UnauthorizedError when logging in with unknown email', async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(null);

    await expect(
      authService.login({
        email: 'unknown@example.com',
        password: 'Password123!',
      })
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('throws UnauthorizedError when logging in with wrong password', async () => {
    vi.mocked(userRepo.findByEmail).mockResolvedValue(mockUser);

    await expect(
      authService.login({
        email: 'alice@example.com',
        password: 'WrongPassword!',
      })
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('logs in successfully when email and password match', async () => {
    const { hashPassword } = await import('../../src/utils/password');
    const validHash = await hashPassword('CorrectPass123!');
    vi.mocked(userRepo.findByEmail).mockResolvedValue({
      ...mockUser,
      passwordHash: validHash,
    });

    const result = await authService.login({
      email: '  ALICE@example.com ',
      password: 'CorrectPass123!',
    });

    expect(userRepo.findByEmail).toHaveBeenCalledWith('alice@example.com');
    expect(result.user.email).toBe('alice@example.com');
    expect(result.token.split('.')).toHaveLength(3);
  });
});
