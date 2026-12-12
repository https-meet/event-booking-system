import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { loginApi, registerApi } from '../api/auth.api';
import { configureApiClient } from '../api/client';
import { LoginRequest, RegisterRequest, User } from '../types/user';

const TOKEN_STORAGE_KEY = 'auth_token';
const USER_STORAGE_KEY = 'auth_user';

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (credentials: LoginRequest) => Promise<User>;
  register: (payload: RegisterRequest) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface StoredAuthState {
  token: string | null;
  user: User | null;
}

function readStoredAuthState(): StoredAuthState {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const rawUser = localStorage.getItem(USER_STORAGE_KEY);
  if (!token || !rawUser) {
    return { token: null, user: null };
  }

  try {
    const parsed = JSON.parse(rawUser) as User;
    if (parsed && typeof parsed.id === 'string' && typeof parsed.role === 'string') {
      return { token, user: parsed };
    }
  } catch {
    // Corrupted localStorage data is cleared below.
  }

  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  return { token: null, user: null };
}

/**
 * Provides authentication state and actions backed by localStorage and the shared API client.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<StoredAuthState>(readStoredAuthState);
  const tokenRef = useRef<string | null>(authState.token);

  useEffect(() => {
    tokenRef.current = authState.token;
  }, [authState.token]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    tokenRef.current = null;
    setAuthState({ token: null, user: null });
  }, []);

  useEffect(() => {
    configureApiClient({
      getToken: () => tokenRef.current,
      onUnauthorized: logout,
    });
  }, [logout]);

  const login = useCallback(async (credentials: LoginRequest): Promise<User> => {
    const response = await loginApi(credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user));
    tokenRef.current = response.token;
    setAuthState({ token: response.token, user: response.user });
    return response.user;
  }, []);

  const register = useCallback(async (payload: RegisterRequest): Promise<User> => {
    const response = await registerApi(payload);
    return response.user;
  }, []);

  const value: AuthContextValue = {
    user: authState.user,
    token: authState.token,
    isAuthenticated: Boolean(authState.token && authState.user),
    isAdmin: authState.user?.role === 'ADMIN',
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
