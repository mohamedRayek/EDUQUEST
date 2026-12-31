import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStore.getUser());
  const [ready] = useState(true);

  // Keep tabs in sync: logging out in one tab logs out the others.
  useEffect(() => {
    const onStorage = () => setUser(tokenStore.getUser());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api.login(email, password);
    const next = {
      token: res.accessToken,
      role: (res.role || 'STUDENT').toUpperCase(),
      userId: res.userId,
      email
    };
    tokenStore.set(next.token);
    tokenStore.setUser(next);
    setUser(next);
    return next;
  }, []);

  const register = useCallback(
    async (kind, payload) => {
      const res =
        kind === 'teacher'
          ? await api.registerTeacher(payload)
          : await api.registerStudent(payload);
      // The register endpoints return 201 with plain text, not a token,
      // so the new account signs in straight away.
      const session = await api.login(payload.email, payload.password);
      const next = {
        token: session.accessToken,
        role: (session.role || 'STUDENT').toUpperCase(),
        userId: session.userId,
        email: payload.email,
        name: payload.name
      };
      tokenStore.set(next.token);
      tokenStore.setUser(next);
      setUser(next);
      return { session: next, message: typeof res === 'string' ? res : null };
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* the token may already be dead — clearing locally is what matters */
    }
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      isAuthed: Boolean(user?.token),
      role: user?.role || null,
      isTeacher: user?.role === 'TEACHER' || user?.role === 'ADMIN',
      isStudent: user?.role === 'STUDENT',
      login,
      register,
      logout
    }),
    [user, ready, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
