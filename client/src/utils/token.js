/**
 * JWT Token Utilities for PrepPilot
 * Handles parsing, expiration detection, and secure session cleanup.
 */

export const tokenExpiresAt = (token) => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return 0;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Number.isFinite(payload.exp) ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
};

export const isTokenExpired = (token) => Date.now() >= tokenExpiresAt(token);

export const getValidToken = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;

  if (isTokenExpired(token)) {
    clearAuthSession();
    return null;
  }

  return token;
};

export const clearAuthSession = () => {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('preppilot_') && !key.includes('auth_redirect')) {
        localStorage.removeItem(key);
      }
    });
  } catch (e) {
    console.warn('[Token Utility] Error clearing auth session:', e.message);
  }
};

