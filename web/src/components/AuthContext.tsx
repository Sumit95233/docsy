"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { fetchMe, loginGuest, loginUser, registerUser } from "@/lib/api";
import type { UserProfile } from "@/lib/types";

const TOKEN_KEY = "docsy-token";

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  ready: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<UserProfile>;
  register: (name: string, email: string, password: string) => Promise<UserProfile>;
  continueAsGuest: () => Promise<UserProfile>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUser: (u: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const persist = useCallback(
    (nextToken: string | null, nextUser: UserProfile | null, remember = true) => {
      setToken(nextToken);
      setUser(nextUser);
      try {
        localStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        if (nextToken) {
          (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, nextToken);
        }
      } catch {
        // ignore storage failure
      }
    },
    []
  );

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    } catch {
      saved = null;
    }
    if (!saved) {
      setReady(true);
      return;
    }
    fetchMe(saved)
      .then((profile) => {
        setToken(saved);
        setUser(profile);
      })
      .catch(() => {
        persist(null, null);
      })
      .finally(() => setReady(true));
  }, [persist]);

  const login = useCallback(
    async (email: string, password: string, remember = true) => {
      const res = await loginUser(email, password);
      persist(res.token, res.user, remember);
      return res.user;
    },
    [persist]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await registerUser(name, email, password);
      persist(res.token, res.user);
      return res.user;
    },
    [persist]
  );

  const continueAsGuest = useCallback(async () => {
    const res = await loginGuest();
    persist(res.token, res.user);
    return res.user;
  }, [persist]);

  const logout = useCallback(() => {
    persist(null, null);
  }, [persist]);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const profile = await fetchMe(token);
      setUser(profile);
    } catch {
      // keep existing state on transient errors
    }
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        ready,
        login,
        register,
        continueAsGuest,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
