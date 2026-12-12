import { Request, Response } from 'express';
import { LoginBody, RegisterBody } from './auth.schemas';
import { AuthService } from './auth.service';

/**
 * Thin HTTP controller translating Express auth requests to AuthService calls.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RegisterBody;
    const user = await this.authService.register(body);
    res.status(201).json({ user });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const body = req.body as LoginBody;
    const result = await this.authService.login(body);
    res.status(200).json(result);
  };
}
