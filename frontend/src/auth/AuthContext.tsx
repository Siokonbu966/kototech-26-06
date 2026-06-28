import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import { isLoggedIn, startLogin, revokeToken } from './pkce';

export interface AuthState {
  loggedIn: boolean;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoggedIn(isLoggedIn());
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async () => {
    await startLogin();
  };

  const logout = async () => {
    await revokeToken();
    refresh();
  };

  return (
    <AuthContext.Provider value={{ loggedIn, loading, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}
