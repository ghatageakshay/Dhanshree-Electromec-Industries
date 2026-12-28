import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('de_token')));

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('de_token');
    if (!token) {
      setUser(null);
      setProfile(null);
      setSubscription(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      setProfile(data.profile);
      setSubscription(data.subscription);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        localStorage.removeItem('de_token');
        setUser(null);
        setProfile(null);
        setSubscription(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const setSession = (data) => {
    localStorage.setItem('de_token', data.token);
    setUser(data.user);
    setProfile(data.profile || null);
    setSubscription(data.subscription || null);
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    localStorage.removeItem('de_token');
    setUser(null);
    setProfile(null);
    setSubscription(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, profile, subscription, loading, setSession, refreshMe, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
