import { createContext, ReactNode, useContext } from 'react';
import { LoginRequest, RegisterRequest, User } from '../types/user';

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

export function AuthProvider({ children }: { children: ReactNode }) {
  const value: AuthContextValue = {
    user: null,
    token: null,
    isAuthenticated: false,
    isAdmin: false,
    login: async () => ({ id: '', name: '', email: '', role: 'USER' }),
    register: async () => ({ id: '', name: '', email: '', role: 'USER' }),
    logout: () => undefined,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
