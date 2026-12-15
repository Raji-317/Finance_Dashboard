import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { API_URL, parseResponseError } from '../lib/api';

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [role, setRole] = useState(() => localStorage.getItem('finance_role') || 'Admin');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('finance_theme') === 'dark');
  const [token, setToken] = useState(() => localStorage.getItem('finance_token'));
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem('finance_token'));

  useEffect(() => {
    localStorage.setItem('finance_role', role);
  }, [role]);

  useEffect(() => {
    localStorage.setItem('finance_theme', darkMode ? 'dark' : 'light');
    if (darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [darkMode]);

  const logout = useCallback(() => {
    localStorage.removeItem('finance_token');
    setToken(null);
    setIsAuthenticated(false);
  }, []);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    fetch(`${API_URL}/api/auth/me`, {
      headers: { 'x-auth-token': token },
    })
      .then((res) => {
        if (!cancelled && res.status === 401) {
          logout();
        }
      })
      .catch(() => {
        // Ignore transient network errors on initial check
      });

    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const toggleRole = (newRole) => setRole(newRole);
  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const login = async (email, password) => {
    const trimmedEmail = (email || '').trim();
    if (!trimmedEmail || !password) {
      return { success: false, error: 'Email and password are required.' };
    }

    try {
      let res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      let loginMsg = '';
      if (!res.ok) {
        loginMsg = await parseResponseError(res, 'Authentication failed');
      }

      // Auto-register only when user does not exist (404, or legacy 400 Invalid Credentials)
      const shouldAttemptRegister =
        res.status === 404 ||
        (res.status === 400 && (loginMsg === 'User not found' || loginMsg === 'Invalid Credentials'));

      if (shouldAttemptRegister) {
        const regRes = await fetch(`${API_URL}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: trimmedEmail, password }),
        });

        if (!regRes.ok) {
          const regMsg = await parseResponseError(regRes, 'Registration failed');
          if (regMsg === 'User already exists') {
            return { success: false, error: 'Invalid email or password.' };
          }
          return { success: false, error: regMsg };
        }
        res = regRes;
      } else if (!res.ok) {
        return { success: false, error: loginMsg };
      }

      const data = await res.json();
      if (!data?.token) {
        return { success: false, error: 'Invalid authentication response from server.' };
      }

      localStorage.setItem('finance_token', data.token);
      setToken(data.token);
      setRole(data.role || 'Admin');
      setIsAuthenticated(true);
      return { success: true };
    } catch (err) {
      console.error('Login error:', err);
      return {
        success: false,
        error: 'Unable to reach the server. Please verify the backend server is running.',
      };
    }
  };

  const isAdmin = role === 'Admin';

  return (
    <AuthContext.Provider
      value={{ role, toggleRole, darkMode, toggleDarkMode, isAdmin, isAuthenticated, login, logout, token }}
    >
      {children}
    </AuthContext.Provider>
  );
};
