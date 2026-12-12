import { ConflictError } from '../../shared/errors/AppError';
import { PasswordHasher } from '../../shared/services/PasswordHasher';
import { TokenService } from '../../shared/services/TokenService';
import { UserRepository } from '../users/user.repository';
import { PublicUser, UserRecord } from '../users/user.types';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

/**
 * Handles user registration and credential authentication business rules.
 */
export class AuthService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  /**
   * Registers a new standard USER account after checking email uniqueness.
   * @throws ConflictError if the normalized email is already registered.
   */
  async register(input: RegisterInput): Promise<PublicUser> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
      throw new ConflictError('Email is already registered.', 'EMAIL_ALREADY_REGISTERED');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    // Registration always assigns USER; ADMIN accounts are only created via seed.
    const created = await this.userRepo.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: 'USER',
    });

    return toPublicUser(created);
  }

  async login(_input: LoginInput): Promise<LoginResult> {
    void this.tokenService;
    return {
      token: '',
      user: { id: '', name: '', email: '', role: 'USER' },
    };
  }
}
