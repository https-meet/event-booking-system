import { Router } from 'express';
import { validateBody } from '../../shared/middleware/validate';
import { AuthController } from './auth.controller';
import { loginSchema, registerSchema } from './auth.schemas';

/**
 * Creates Express routes for authentication endpoints (/api/auth).
 */
export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);

  return router;
}
