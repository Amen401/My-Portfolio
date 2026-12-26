import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest, registerUnauthorizedHandler } from '../lib/api';
import { clearStoredSession, readStoredSession, saveStoredSession } from '../lib/auth';
import type { AuthUser, LoginResponse } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  updateUserName: (fullName: string, username: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<{ token: string; user: AuthUser } | null>(() =>
    readStoredSession(),
  );

  const logout = useCallback(() => {
    clearStoredSession();
    setSession(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearStoredSession();
      setSession(null);
    });
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const data = await apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: { username, password },
      skipAuthRedirect: true,
    });
    saveStoredSession(data.token, data.user);
    setSession({ token: data.token, user: data.user });
  }, []);

  const updateUserName = useCallback((fullName: string, username: string) => {
    setSession((prev) => {
      if (!prev) return null;
      const updated = { ...prev.user, fullName, username };
      saveStoredSession(prev.token, updated);
      return { ...prev, user: updated };
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        isAuthenticated: Boolean(session?.token),
        login,
        logout,
        updateUserName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
