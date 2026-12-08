import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

interface StaffSession {
  authenticated: true;
  staffId: string;
  name: string;
  roles: string[];
}

type SessionState =
  | { status: 'loading' | 'anonymous' | 'error'; staff: null }
  | { status: 'authenticated'; staff: StaffSession };

function validSession(value: unknown): value is StaffSession {
  return (
    typeof value === 'object' &&
    value !== null &&
    'authenticated' in value &&
    value.authenticated === true &&
    'staffId' in value &&
    typeof value.staffId === 'string' &&
    !!value.staffId.trim() &&
    'name' in value &&
    typeof value.name === 'string' &&
    !!value.name.trim() &&
    'roles' in value &&
    Array.isArray(value.roles) &&
    value.roles.length > 0 &&
    value.roles.every((role: unknown) => typeof role === 'string' && !!role.trim())
  );
}

const SessionContext = createContext<{ session: SessionState; refresh: () => void } | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>({ status: 'loading', staff: null });
  const pending = useRef<AbortController | null>(null);

  const clear = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    setSession({ status: 'loading', staff: null });
  }, []);

  const refresh = useCallback(async () => {
    // Header and dashboard consume this one provider; concurrent refresh events share its request.
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setSession({ status: 'loading', staff: null });
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch('/api/auth/session', {
        credentials: 'same-origin',
        cache: 'no-store',
        signal: controller.signal
      });
      if (pending.current !== controller) return;
      if (response.status === 401 || response.status === 403) {
        setSession({ status: 'anonymous', staff: null });
        return;
      }
      if (!response.ok) throw new Error('Session unavailable');
      const value: unknown = await response.json();
      if (!validSession(value)) throw new Error('Invalid session response');
      if (pending.current === controller) setSession({ status: 'authenticated', staff: value });
    } catch {
      if (pending.current === controller) setSession({ status: 'error', staff: null });
    } finally {
      window.clearTimeout(timeout);
      if (pending.current === controller) pending.current = null;
    }
  }, []);

  useEffect(() => {
    void refresh();
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) void refresh();
    };
    const visibility = () => {
      if (document.visibilityState === 'visible') void refresh();
      else clear();
    };
    window.addEventListener('pageshow', restore);
    window.addEventListener('pagehide', clear);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      pending.current?.abort();
      pending.current = null;
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('pagehide', clear);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [refresh, clear]);

  return (
    <SessionContext.Provider
      value={{
        session,
        refresh: () => {
          void refresh();
        }
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession requires SessionProvider');
  const { session } = value;
  const message =
    session.status === 'loading'
      ? 'Checking session…'
      : session.status === 'error'
        ? 'Unable to check your session. Please retry.'
        : session.status === 'anonymous'
          ? 'You are signed out.'
          : '';
  return { ...value, message };
}
