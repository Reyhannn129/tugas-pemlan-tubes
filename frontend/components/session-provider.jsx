"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { apiRequest } from "@/lib/api";
import { getSessionToken, getSessionUser, loginSession, logoutSession, registerSession } from "@/lib/session";

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => {
      setToken(getSessionToken());
      setUser(getSessionUser());
      setHydrated(true);
    };
    sync();
    window.addEventListener("session-changed", sync);
    window.addEventListener("session-expired", sync);
    return () => {
      window.removeEventListener("session-changed", sync);
      window.removeEventListener("session-expired", sync);
    };
  }, []);

  const value = useMemo(() => ({
    token,
    user,
    hydrated,
    isAuthenticated: Boolean(token && user),
    login: async (email, password) => {
      const nextUser = await loginSession(email, password);
      const nextToken = getSessionToken();
      setToken(nextToken);
      setUser(nextUser);
      setHydrated(true);
      window.dispatchEvent(new Event("session-changed"));
      return nextUser;
    },
    register: registerSession,
    logout: () => {
      logoutSession();
      setToken(null);
      setUser(null);
    },
    request: apiRequest,
  }), [token, user, hydrated]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession must be used inside SessionProvider");
  return context;
}
