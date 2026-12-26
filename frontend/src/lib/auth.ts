import type { AuthUser } from '../types';

export const TOKEN_KEY = 'portfolio_auth_token';
export const USER_KEY = 'portfolio_auth_user';

export function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64)) as { exp?: number };
    if (typeof payload.exp !== 'number') return true;
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

export function readStoredSession(): { token: string; user: AuthUser } | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser || isTokenExpired(token)) {
      clearStoredSession();
      return null;
    }
    const user = JSON.parse(rawUser) as AuthUser;
    if (!user?.id || !user?.username) {
      clearStoredSession();
      return null;
    }
    return { token, user };
  } catch {
    clearStoredSession();
    return null;
  }
}

export function saveStoredSession(token: string, user: AuthUser): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearStoredSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage errors
  }
}
