import { ApiErrorDetail } from '../types/api';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[];

  constructor(message: string, status: number, code: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiClientConfig {
  getToken: () => string | null;
  onUnauthorized: () => void;
}

export interface RequestOptions extends RequestInit {
  skipUnauthorizedHandler?: boolean;
}

export function configureApiClient(_config: ApiClientConfig): void {
  // Stub
}

export async function apiRequest<T>(_path: string, _options: RequestOptions = {}): Promise<T> {
  return undefined as T;
}
