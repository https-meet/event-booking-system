export interface ErrorDetail {
  field: string;
  message: string;
}

/**
 * Base application error carrying an HTTP status code and stable error code.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ErrorDetail[];

  constructor(message: string, statusCode = 500, code = 'ERROR', details?: ErrorDetail[]) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, _details?: ErrorDetail[]) {
    super(message);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string, _code?: string) {
    super(message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string, _code?: string) {
    super(message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, _code?: string) {
    super(message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, _code?: string) {
    super(message);
  }
}
