import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';

const OperationsContext = createContext(null);

export function OperationsProvider({ children }) {
  const { user: authUser } = useAuth();
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState(null);

  const notify = (message, tone = 'success') => {
    setToast({ id: Date.now(), message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev));
    }, 3000);
  };

  const user = useMemo(() => {
    if (!authUser) return { name: 'User', role: '', email: '', avatar: null };
    return {
      ...authUser,
      id: authUser._id || authUser.id,
      name: authUser.name || 'User',
      email: authUser.email || '',
      role: authUser.role || '',
      avatar: authUser.avatar || null,
    };
  }, [authUser]);

  const value = useMemo(
    () => ({
      user,
      globalSearch,
      setGlobalSearch,
      toast,
      dismissToast: () => setToast(null),
      notify,
    }),
    [user, globalSearch, toast]
  );

  return <OperationsContext.Provider value={value}>{children}</OperationsContext.Provider>;
}

export function useOperations() {
  const ctx = useContext(OperationsContext);
  if (!ctx) throw new Error('useOperations must be used within OperationsProvider');
  return ctx;
}
