import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [role, setRole] = useState(() => localStorage.getItem('finance_role') || 'Admin');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('finance_theme') === 'dark');
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem('finance_token'));
  const [token, setToken] = useState(() => localStorage.getItem('finance_token'));

  useEffect(() => { localStorage.setItem('finance_role', role); }, [role]);
  useEffect(() => {
    localStorage.setItem('finance_theme', darkMode ? 'dark' : 'light');
    if (darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [darkMode]);

  const toggleRole = (newRole) => setRole(newRole);
  const toggleDarkMode = () => setDarkMode(!darkMode);

  const login = async (email, password) => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      // First try to login
      let res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      // If user not found (400), try to register them (auto-register for seamless experience)
      if (res.status === 400) {
        res = await fetch(`${API_URL}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
      }

      if (!res.ok) throw new Error('Authentication failed');
      const data = await res.json();
      
      localStorage.setItem('finance_token', data.token);
      setToken(data.token);
      setRole(data.role || 'Admin');
      setIsAuthenticated(true);
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('finance_token');
    setToken(null);
    setIsAuthenticated(false);
  };

  const isAdmin = role === 'Admin';

  return (
    <AuthContext.Provider value={{ role, toggleRole, darkMode, toggleDarkMode, isAdmin, isAuthenticated, login, logout, token }}>
      {children}
    </AuthContext.Provider>
  );
};
