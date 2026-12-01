import React, { createContext, useContext, useState, useEffect } from 'react';
import { storage } from '../services/storage';
import { authApi, normalizeUserRole } from '../services/api';

const AuthContext = createContext({
  user: null,
  token: null,
  isLoading: true,
  login: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore stored session on startup
  useEffect(() => {
    async function loadStoredAuth() {
      try {
        const storedToken = await storage.getToken();
        const storedUser = await storage.getUser();
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser({
            ...storedUser,
            role: normalizeUserRole(storedUser.role),
          });
        }
      } catch (e) {
        console.error('Failed to load initial auth state:', e);
      } finally {
        setIsLoading(false);
      }
    }
    loadStoredAuth();
  }, []);

  const login = async ({ role, identifier, password }) => {
    try {
      const data = await authApi.login({ role, identifier, password });
      if (data && data.token) {
        const normalizedUser = {
          ...data.user,
          role: normalizeUserRole(data.user?.role, role),
        };
        await storage.saveToken(data.token);
        await storage.saveUser(normalizedUser);
        setToken(data.token);
        setUser(normalizedUser);
        return { ...data, user: normalizedUser };
      }
      throw new Error(data?.message || 'Authentication failed');
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      await storage.clearSession();
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Failed to log out cleanly:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
