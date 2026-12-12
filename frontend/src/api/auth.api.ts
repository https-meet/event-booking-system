import {
  AuthLoginResponse,
  AuthRegisterResponse,
  LoginRequest,
  RegisterRequest,
} from '../types/user';
import { apiRequest } from './client';

export function loginApi(payload: LoginRequest): Promise<AuthLoginResponse> {
  return apiRequest<AuthLoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipUnauthorizedHandler: true,
  });
}

export function registerApi(payload: RegisterRequest): Promise<AuthRegisterResponse> {
  return apiRequest<AuthRegisterResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipUnauthorizedHandler: true,
  });
}
