import type { Role } from '@prisma/client';
import { ConflictError, UnauthorizedError } from '../errors/app-error';
import type { IUserRepository, UserRecord } from '../repositories/user.repository';
import { signToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';
import type { LoginInput, RegisterInput } from '../validators/auth.validator';

export interface PublicUserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponseDto {
  user: PublicUserDto;
  token: string;
}

/**
 * Handles user registration and credential authentication.
 */
export class AuthService {
  constructor(private readonly userRepository: IUserRepository) {}

  async register(input: RegisterInput): Promise<AuthResponseDto> {
    const email = this.normalizeEmail(input.email);
    const existing = await this.userRepository.findByEmail(email);

    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    // Self-registration always assigns standard USER role to prevent privilege escalation.
    const createdUser = await this.userRepository.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: 'USER',
    });

    return this.buildAuthResponse(createdUser);
  }

  async login(input: LoginInput): Promise<AuthResponseDto> {
    const email = this.normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(email);

    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private buildAuthResponse(user: UserRecord): AuthResponseDto {
    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    };
  }
}
