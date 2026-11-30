import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthContextType, User } from '../types/auth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearError = () => setAuthError(null);

  const checkAuth = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        credentials: 'include',
      });

      if (response.ok) {
        const userData: User = await response.json();
        setUser(userData);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = (returnTo?: string) => {
    const url = returnTo
      ? `${API_BASE_URL}/api/v1/auth/google/login?return_to=${encodeURIComponent(returnTo)}`
      : `${API_BASE_URL}/api/v1/auth/google/login`;
    window.location.href = url;
  };

  const loginDemo = async () => {
    try {
      setIsLoading(true);
      setAuthError(null);
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/demo-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      if (res.ok) {
        await checkAuth();
        window.location.href = '/dashboard';
      } else {
        let msg = `Demo login failed (HTTP ${res.status}).`;
        try {
          const data = await res.json();
          msg = data.detail || data.message || msg;
        } catch {
          // keep default message
        }
        setAuthError(msg);
      }
    } catch (err: any) {
      setAuthError(
        err?.message === 'Failed to fetch'
          ? 'Unable to reach backend server. It may be waking up—please try again in a few seconds.'
          : err?.message || 'Demo login failed unexpectedly.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } finally {
      setUser(null);
      window.location.href = '/login';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        authError,
        clearError,
        login,
        loginDemo,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
