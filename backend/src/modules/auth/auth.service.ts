import { PasswordHasher } from '../../shared/services/PasswordHasher';
import { TokenService } from '../../shared/services/TokenService';
import { UserRepository } from '../users/user.repository';
import { PublicUser } from '../users/user.types';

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

/**
 * Handles user registration and credential authentication business rules.
 */
export class AuthService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async register(_input: RegisterInput): Promise<PublicUser> {
    void this.userRepo;
    void this.passwordHasher;
    return { id: '', name: '', email: '', role: 'USER' };
  }

  async login(_input: LoginInput): Promise<LoginResult> {
    void this.tokenService;
    return {
      token: '',
      user: { id: '', name: '', email: '', role: 'USER' },
    };
  }
}
