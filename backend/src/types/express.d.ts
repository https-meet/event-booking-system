import { TokenPayload } from '../shared/services/TokenService';

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }

    interface Locals {
      validatedQuery?: unknown;
    }
  }
}
