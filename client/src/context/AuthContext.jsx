import React, { createContext, useState, useEffect, useCallback } from 'react';
import axiosClient from '../api/axiosClient';
import { tokenExpiresAt, isTokenExpired, clearAuthSession } from '../utils/token';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken && isTokenExpired(savedToken)) {
      clearAuthSession();
      return null;
    }
    return savedToken || null;
  });

  const [user, setUser] = useState(() => {
    const savedToken = localStorage.getItem('token');
    if (!savedToken || isTokenExpired(savedToken)) {
      clearAuthSession();
      return null;
    }
    try {
      const saved = localStorage.getItem('user');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...parsed,
          id: parsed.id || parsed._id,
          _id: parsed._id || parsed.id,
        };
      }
    } catch (e) {
      console.warn('Failed to parse saved user from localStorage');
    }
    return null;
  });

  const [loading, setLoading] = useState(true);

  const normalizeUser = (userData) => {
    if (!userData) return null;
    const userId = userData.id || userData._id;
    return {
      ...userData,
      id: userId,
      _id: userId,
    };
  };

  useEffect(() => {
    let active = true;
    const loadUser = async () => {
      if (!token || isTokenExpired(token)) {
        clearAuthSession();
        setUser(null);
        setToken(null);
        setLoading(false);
        return;
      }
      try {
        const response = await axiosClient.get('/auth/me');
        const norm = normalizeUser(response.data.user);
        if (active && norm) {
          setUser(norm);
          localStorage.setItem('user', JSON.stringify(norm));
        }
      } catch (err) {
        console.error('Failed to authenticate stored token:', err);
        if (active) logout();
      } finally {
        if (active) setLoading(false);
      }
    };

    loadUser();
    return () => { active = false; };
  }, [token]);

  const login = async (email, password) => {
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : email;
    const res = await axiosClient.post('/auth/login', { email: cleanEmail, password });
    const { token: newToken, user: userData } = res.data;
    const norm = normalizeUser(userData);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(norm));
    setToken(newToken);
    setUser(norm);
    return norm;
  };

  const register = async (name, email, password, targetRole) => {
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : email;
    const cleanName = typeof name === 'string' ? name.trim() : name;
    const cleanRole = typeof targetRole === 'string' ? targetRole.trim() : targetRole;
    const res = await axiosClient.post('/auth/register', { name: cleanName, email: cleanEmail, password, targetRole: cleanRole });
    const { token: newToken, user: userData } = res.data;
    const norm = normalizeUser(userData);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(norm));
    setToken(newToken);
    setUser(norm);
    return norm;
  };

  const logout = useCallback(() => {
    clearAuthSession();
    sessionStorage.clear();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!token) return;
    const expire = () => {
      if (isTokenExpired(token) && localStorage.getItem('token') === token) {
        logout();
        sessionStorage.setItem('preppilot_auth_redirect_reason', 'Your session has expired. Please sign in again.');
      }
    };
    const timer = window.setTimeout(expire, Math.max(0, tokenExpiresAt(token) - Date.now()));
    window.addEventListener('focus', expire);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', expire);
    };
  }, [token, logout]);

  useEffect(() => {
    const sync = (event) => {
      if (event.storageArea === localStorage && (event.key === 'token' || event.key === null)) {
        setUser(null);
        const nextToken = localStorage.getItem('token');
        setLoading(Boolean(nextToken));
        setToken(nextToken);
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [logout]);

  const updateUser = useCallback((updatedData) => {
    setUser((prev) => {
      const nextUser = normalizeUser({ ...prev, ...updatedData });
      if (nextUser) {
        localStorage.setItem('user', JSON.stringify(nextUser));
      }
      return nextUser;
    });
  }, []);

  // PLACEHOLDER: No /api/auth/forgot-password endpoint exists in server/routes/authRoutes.js yet.
  // Replace the simulated delay below with `axiosClient.post('/auth/forgot-password', { email: cleanEmail })`
  // once the backend password-reset route and email provider are implemented.
  const requestPasswordReset = useCallback(async (email) => {
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail) {
      throw new Error('Please enter a valid email address.');
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
    return {
      isPlaceholder: true,
      message: `Password reset request prepared for ${cleanEmail}. Connect POST /api/auth/forgot-password on the backend to send real reset emails.`,
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateUser, requestPasswordReset }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;

