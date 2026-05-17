/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/immutability */
/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { UserResponse } from "@/types";

// ─── Context ────────────────────────────────────────────────────────────────

interface AuthContextValue {
  user: UserResponse | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ───────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const {
    user,
    isAuthenticated,
    token,
    expiration,
    logout: storeLogout,
  } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Verificar si el token expiró al montar
    if (token && expiration) {
      const isExpired = new Date(expiration) <= new Date();
      if (isExpired) {
        handleLogout();
        return;
      }
    }

    setIsLoading(false);
  }, []);

  // Verificar expiración cada minuto
  useEffect(() => {
    if (!token || !expiration) return;

    const interval = setInterval(() => {
      const isExpired = new Date(expiration) <= new Date();
      if (isExpired) handleLogout();
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, [token, expiration]);

  const handleLogout = () => {
    storeLogout();
    setIsLoading(false);
    router.replace("/login");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ───────────────────────────────────────────────────────────────────

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return context;
}
