import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getApiErrorMessage, setUnauthorizedHandler, tokenStorage } from '../services/api.js';
import * as authService from '../services/authService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const isAuthenticated = Boolean(user && tokenStorage.get());

  const clearSession = useCallback((message = null) => {
    tokenStorage.clear();
    setUser(null);
    setOrganization(null);
    if (message) setAuthError(message);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = tokenStorage.get();
    if (!token) {
      clearSession();
      return null;
    }
    const { user: profile, organization: org } = await authService.fetchCurrentUser();
    setUser(profile);
    setOrganization(org ?? (profile?.organizationId && typeof profile.organizationId === 'object' ? profile.organizationId : null));
    setAuthError(null);
    return profile;
  }, [clearSession]);

  useEffect(() => {
    setUnauthorizedHandler(({ message }) => {
      clearSession(message || 'Your session expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const token = tokenStorage.get();
      if (!token) {
        if (mounted) setIsLoading(false);
        return;
      }
      const cached = tokenStorage.getCachedUser();
      if (cached && mounted) setUser(cached);
      try {
        await refreshUser();
      } catch (err) {
        if (!mounted) return;
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          clearSession(getApiErrorMessage(err, 'Your session is no longer valid. Please sign in again.'));
        } else {
          setAuthError(getApiErrorMessage(err, 'Unable to verify session. Please check your connection.'));
          if (!cached) clearSession();
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshUser, clearSession]);

  const login = useCallback(async ({ email, password, remember = true }) => {
    setAuthError(null);
    const session = await authService.login({ email: email.trim(), password }, { remember });
    setUser(session.user);
    setOrganization(session.organization ?? null);
    try {
      const { user: profile, organization: org } = await authService.fetchCurrentUser();
      setUser(profile);
      setOrganization(org ?? session.organization ?? null);
      return { user: profile, organization: org ?? session.organization ?? null };
    } catch {
      return session;
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    try {
      await authService.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      organization,
      isAuthenticated,
      isLoading,
      authError,
      setAuthError,
      login,
      logout,
      refreshUser,
      clearSession,
      hasRole: (...roles) => roles.flat().includes(user?.role),
    }),
    [user, organization, isAuthenticated, isLoading, authError, login, logout, refreshUser, clearSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
