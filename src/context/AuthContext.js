import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { storage } from '../services/storage';
import {
  authApi,
  normalizeUserRole,
  isJwtExpired,
  setUnauthorizedHandler,
} from '../services/api';

const AuthContext = createContext({
  user: null,
  token: null,
  isLoading: true,
  login: async () => {},
  completeLogin: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(async () => {
    try {
      await storage.clearSession();
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Failed to log out cleanly:', error);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Restore stored session on startup (drop expired JWT cleanly so LoginScreen auto-fills)
  useEffect(() => {
    async function loadStoredAuth() {
      try {
        const storedToken = await storage.getToken();
        const storedUser = await storage.getUser();
        if (storedToken && storedUser) {
          if (isJwtExpired(storedToken)) {
            await storage.clearSession();
          } else {
            setToken(storedToken);
            setUser({
              ...storedUser,
              role: normalizeUserRole(storedUser.role),
            });
          }
        }
      } catch (e) {
        console.error('Failed to load initial auth state:', e);
      } finally {
        setIsLoading(false);
      }
    }
    loadStoredAuth();
  }, []);

  const completeLogin = async (data, fallbackRole = 'STUDENT') => {
    if (!data || !data.token) {
      throw new Error(data?.message || 'Authentication failed');
    }
    const normalizedUser = {
      ...data.user,
      role: normalizeUserRole(data.user?.role, fallbackRole),
    };
    await storage.saveToken(data.token);
    await storage.saveUser(normalizedUser);
    setToken(data.token);
    setUser(normalizedUser);
    return { ...data, user: normalizedUser };
  };

  const login = async ({ role, identifier, password, deferCommit = false }) => {
    try {
      const data = await authApi.login({ role, identifier, password });
      if (data && data.token) {
        const normalizedUser = {
          ...data.user,
          role: normalizeUserRole(data.user?.role, role),
        };
        const result = { ...data, user: normalizedUser };
        if (deferCommit) {
          return result;
        }
        return await completeLogin(result, role);
      }
      throw new Error(data?.message || 'Authentication failed');
    } catch (error) {
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, completeLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
