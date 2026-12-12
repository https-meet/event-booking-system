import { ApiErrorDetail, ApiErrorEnvelope } from '../types/api';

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

let clientConfig: ApiClientConfig = {
  getToken: () => localStorage.getItem('auth_token'),
  onUnauthorized: () => undefined,
};

/**
 * Registers token lookup and 401 logout callbacks for the shared fetch client.
 */
export function configureApiClient(config: ApiClientConfig): void {
  clientConfig = config;
}

function getBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL || 'http://localhost:4000';
  return configured.replace(/\/$/, '');
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as Partial<ApiErrorEnvelope>;
    if (body?.error && typeof body.error.message === 'string') {
      return new ApiError(
        body.error.message,
        response.status,
        body.error.code || 'API_ERROR',
        body.error.details,
      );
    }
  } catch {
    // Non-JSON error bodies fall through to the generic message below.
  }

  return new ApiError(
    `Request failed with status ${response.status}.`,
    response.status,
    'API_ERROR',
  );
}

/**
 * Performs a typed JSON request against the backend API with auth headers and error parsing.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipUnauthorizedHandler, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);
  if (!headers.has('Content-Type') && rest.body) {
    headers.set('Content-Type', 'application/json');
  }

  const token = clientConfig.getToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${getBaseUrl()}${path}`, {
    ...rest,
    headers,
  });

  if (!response.ok) {
    const apiError = await parseErrorResponse(response);
    if (response.status === 401 && !skipUnauthorizedHandler) {
      clientConfig.onUnauthorized();
    }
    throw apiError;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
