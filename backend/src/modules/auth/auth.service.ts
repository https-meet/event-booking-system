import { ConflictError, UnauthorizedError } from '../../shared/errors/AppError';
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

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password.';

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

  /**
   * Authenticates a user by email and password and issues a signed JWT.
   * @throws UnauthorizedError with INVALID_CREDENTIALS if email or password is wrong.
   */
  async login(input: LoginInput): Promise<LoginResult> {
    const email = input.email.trim().toLowerCase();
    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE, 'INVALID_CREDENTIALS');
    }

    const matches = await this.passwordHasher.compare(input.password, user.passwordHash);
    if (!matches) {
      // Use the exact same error message as unknown email to prevent account enumeration.
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE, 'INVALID_CREDENTIALS');
    }

    const token = this.tokenService.sign({ sub: user.id, role: user.role });
    return { token, user: toPublicUser(user) };
  }
}
