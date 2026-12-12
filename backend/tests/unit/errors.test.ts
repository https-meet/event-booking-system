import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../src/shared/errors/AppError';

describe('AppError hierarchy', () => {
  it('sets 400 VALIDATION_ERROR and details on ValidationError', () => {
    const details = [{ field: 'tickets', message: 'Must be at least 1' }];

    const error = new ValidationError('Invalid input', details);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('Invalid input');
    expect(error.details).toEqual(details);
  });

  it('sets 401 and allows custom code on UnauthorizedError', () => {
    const defaultError = new UnauthorizedError('Authentication required');
    const credentialsError = new UnauthorizedError(
      'Invalid email or password',
      'INVALID_CREDENTIALS',
    );

    expect(defaultError).toBeInstanceOf(AppError);
    expect(defaultError.statusCode).toBe(401);
    expect(defaultError.code).toBe('UNAUTHORIZED');
    expect(credentialsError.statusCode).toBe(401);
    expect(credentialsError.code).toBe('INVALID_CREDENTIALS');
  });

  it('sets 403 FORBIDDEN on ForbiddenError', () => {
    const error = new ForbiddenError('Admin access required');

    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(403);
    expect(error.code).toBe('FORBIDDEN');
  });

  it('sets 404 NOT_FOUND on NotFoundError', () => {
    const error = new NotFoundError('Event not found');

    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
  });

  it('sets 409 and specific business error code on ConflictError', () => {
    const error = new ConflictError('Only 3 seats are available.', 'INSUFFICIENT_SEATS');

    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(409);
    expect(error.code).toBe('INSUFFICIENT_SEATS');
    expect(error.message).toBe('Only 3 seats are available.');
  });
});
