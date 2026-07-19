import React, { createContext, useState, useEffect } from 'react';
import { api } from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Recover session on mount
  useEffect(() => {
    const recoverSession = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const profile = await api.get('/api/auth/profile');
          setUser(profile);
        } catch (error) {
          console.error('Session recovery failed:', error.message);
          localStorage.removeItem('token');
          setUser(null);
        }
      }
      setLoading(false);
    };

    recoverSession();
  }, []);

  const login = async (email, password) => {
    const data = await api.post('/api/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    // Fetch full profile details to ensure other fields are set
    const profile = await api.get('/api/auth/profile');
    setUser(profile);
    return profile;
  };

  const register = async (userData) => {
    const data = await api.post('/api/auth/register', userData);
    localStorage.setItem('token', data.token);
    const profile = await api.get('/api/auth/profile');
    setUser(profile);
    return profile;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
