"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { getSupabaseClient } from "@/lib/supabase";

export type User = {
  id?: string;
  name: string;
  phone: string;
  email?: string;
  avatar?: string;
  address?: string;
  role?: string;
};

type AuthContextType = {
  user: User | null;
  login: (phone: string, name?: string) => void;
  setAuthSession: (user: User, token?: string) => void;
  logout: () => void;
  updateProfile: (details: Partial<User>) => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("naveen_user");
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.error("Failed to read user from localStorage:", e);
    }
  }, []);

  const setAuthSession = useCallback((nextUser: User, token?: string) => {
    setUser(nextUser);
    try {
      localStorage.setItem("naveen_user", JSON.stringify(nextUser));
      if (token) {
        localStorage.setItem("naveen_token", token);
      }
    } catch (e) {
      console.error("Failed to save auth session:", e);
    }
  }, []);

  // Keep in sync with localStorage updates
  const login = useCallback((phone: string, name: string = "Customer") => {
    const newUser = { phone, name };
    setAuthSession(newUser);
  }, [setAuthSession]);

  const logout = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem("naveen_user");
      localStorage.removeItem("naveen_token");
      sessionStorage.removeItem("naveen_pending_auth");
    } catch (e) {
      console.error("Failed to remove user:", e);
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      supabase.auth.signOut().catch(() => {});
    }
  }, []);

  const updateProfile = useCallback((details: Partial<User>) => {
    setUser(prev => {
      const updatedUser = prev ? { ...prev, ...details } : { name: "Customer", phone: "", ...details };
      try {
        localStorage.setItem("naveen_user", JSON.stringify(updatedUser));
      } catch (e) {
        console.error("Failed to save updated profile:", e);
      }
      return updatedUser;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, setAuthSession, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
