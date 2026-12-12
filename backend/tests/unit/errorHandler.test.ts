import { NextFunction, Request, Response } from 'express';
import { ConflictError, ValidationError } from '../../src/shared/errors/AppError';
import { errorHandler } from '../../src/shared/middleware/errorHandler';

function createMockResponse(): {
  res: Response;
  statusMock: jest.Mock;
  jsonMock: jest.Mock;
} {
  const jsonMock = jest.fn();
  const statusMock = jest.fn().mockReturnValue({ json: jsonMock });
  const res = { status: statusMock } as unknown as Response;
  return { res, statusMock, jsonMock };
}

describe('errorHandler middleware', () => {
  const req = {} as Request;
  const next = jest.fn() as NextFunction;

  it('formats AppError without details into standard error shape', () => {
    const { res, statusMock, jsonMock } = createMockResponse();
    const error = new ConflictError('Only 3 seats are available.', 'INSUFFICIENT_SEATS');

    errorHandler(error, req, res, next);

    expect(statusMock).toHaveBeenCalledWith(409);
    expect(jsonMock).toHaveBeenCalledWith({
      error: {
        code: 'INSUFFICIENT_SEATS',
        message: 'Only 3 seats are available.',
      },
    });
  });

  it('includes details array when ValidationError provides details', () => {
    const { res, statusMock, jsonMock } = createMockResponse();
    const details = [{ field: 'tickets', message: 'Must be >= 1' }];
    const error = new ValidationError('Validation failed', details);

    errorHandler(error, req, res, next);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(jsonMock).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details,
      },
    });
  });

  it('returns 500 without leaking internal error message for unknown errors', () => {
    const { res, statusMock, jsonMock } = createMockResponse();
    const error = new Error('postgres connection string secret-password leaked');

    errorHandler(error, req, res, next);

    expect(statusMock).toHaveBeenCalledWith(500);
    expect(jsonMock).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred.',
      },
    });
  });
});
