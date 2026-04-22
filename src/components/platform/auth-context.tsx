"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const PROJECT_ID = "xagmsawysnwneuojjoqc";
const PUBLIC_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhhZ21zYXd5c253bmV1b2pqb3FjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzMjM1NDIsImV4cCI6MjA5MTg5OTU0Mn0.ZOaqwhfSl11baab6AhMBhtvhO5fxRQzRJPDKjASlg7U";
const API_BASE = `https://${PROJECT_ID}.supabase.co/functions/v1/make-server-64915ce5`;
const TOKEN_KEY = "synapse_token";

type User = {
  id: string;
  name: string;
  email: string;
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  signup: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  apiFetch: (path: string, options?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const initializeAuth = async () => {
      if (typeof window === "undefined") {
        return;
      }

      const storedToken = window.localStorage.getItem(TOKEN_KEY);

      if (!storedToken) {
        if (!cancelled) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const response = await fetch(`${API_BASE}/me`, {
          headers: {
            Authorization: `Bearer ${storedToken}`,
          },
        });
        const payload = await response.json();

        if (cancelled) {
          return;
        }

        if (payload.user) {
          setUser(payload.user);
          setToken(storedToken);
        } else {
          window.localStorage.removeItem(TOKEN_KEY);
          setToken(null);
        }
      } catch {
        if (!cancelled) {
          window.localStorage.removeItem(TOKEN_KEY);
          setToken(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void initializeAuth();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${PUBLIC_ANON_KEY}`,
        },
        body: JSON.stringify({ email, password }),
      });
      const payload = await response.json();

      if (payload.error) {
        return { ok: false, error: payload.error as string };
      }

      setUser(payload.user);
      setToken(payload.access_token);
      window.localStorage.setItem(TOKEN_KEY, payload.access_token);

      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "Login failed.",
      };
    }
  }, []);

  const signup = useCallback(
    async (name: string, email: string, password: string) => {
      try {
        const response = await fetch(`${API_BASE}/signup`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${PUBLIC_ANON_KEY}`,
          },
          body: JSON.stringify({ name, email, password }),
        });
        const payload = await response.json();

        if (payload.error) {
          return { ok: false, error: payload.error as string };
        }

        setUser(payload.user);
        setToken(payload.access_token);
        window.localStorage.setItem(TOKEN_KEY, payload.access_token);

        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : "Signup failed.",
        };
      }
    },
    [],
  );

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  }, []);

  const apiFetch = useCallback(
    (path: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers);
      const isFormData =
        typeof FormData !== "undefined" && options.body instanceof FormData;

      if (!headers.has("Authorization")) {
        headers.set(
          "Authorization",
          `Bearer ${token || PUBLIC_ANON_KEY}`,
        );
      }

      if (!isFormData && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }

      return fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
      });
    },
    [token],
  );

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, signup, logout, apiFetch }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
