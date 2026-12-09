import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('explore_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('explore_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('explore_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('explore_token');
    localStorage.removeItem('explore_user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem('explore_token');
    if (!activeToken) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      if (data?.success && data?.data?.user) {
        setUser(data.data.user);
        localStorage.setItem('explore_user', JSON.stringify(data.data.user));
      }
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshProfile();
    const handleUnauthorized = () => clearSession();
    window.addEventListener('explore:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('explore:unauthorized', handleUnauthorized);
  }, [refreshProfile, clearSession]);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    const { token: newToken, user: loggedUser } = data.data;
    localStorage.setItem('explore_token', newToken);
    localStorage.setItem('explore_user', JSON.stringify(loggedUser));
    setToken(newToken);
    setUser(loggedUser);
    return loggedUser;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    const { token: newToken, user: createdUser } = data.data;
    localStorage.setItem('explore_token', newToken);
    localStorage.setItem('explore_user', JSON.stringify(createdUser));
    setToken(newToken);
    setUser(createdUser);
    return createdUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Stateless JWT logout; ignore network errors
    } finally {
      clearSession();
    }
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('explore_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        refreshProfile,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
