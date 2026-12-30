"use client";

import { useEffect, useState, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import AdminSidebar from "./AdminSidebar";

const THREE_HOURS_MS = 3 * 60 * 60 * 1000; // 3 hours in milliseconds
export const ADMIN_SESSION_KEY = "naveen_admin_auth";
export const ALLOWED_ADMIN_EMAIL = "admin1234@gmail.com";

export interface AdminSession {
  email: string;
  loginTime: number;
  lastActive: number;
}

export function getAdminSession(): AdminSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const session: AdminSession = JSON.parse(raw);
    if (!session || session.email !== ALLOWED_ADMIN_EMAIL) {
      localStorage.removeItem(ADMIN_SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    localStorage.removeItem(ADMIN_SESSION_KEY);
    return null;
  }
}

export function saveAdminSession(email: string) {
  if (typeof window === "undefined") return;
  const now = Date.now();
  const session: AdminSession = {
    email: email.trim().toLowerCase(),
    loginTime: now,
    lastActive: now,
  };
  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
}

export function clearAdminSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ADMIN_SESSION_KEY);
}

export default function AdminAuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const isLoginPage = pathname === "/admin/login";

  // Check auth status
  const checkAuth = useCallback(() => {
    const session = getAdminSession();
    if (!session) {
      return { valid: false, expired: false };
    }

    const now = Date.now();
    const inactiveDuration = now - session.lastActive;

    // Inactivity timeout check (3 hours)
    if (inactiveDuration > THREE_HOURS_MS) {
      clearAdminSession();
      return { valid: false, expired: true };
    }

    // Refresh lastActive timestamp
    session.lastActive = now;
    try {
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    } catch {}

    return { valid: true, expired: false };
  }, []);

  useEffect(() => {
    const { valid, expired } = checkAuth();

    if (isLoginPage) {
      if (valid) {
        router.replace("/admin");
      } else {
        setIsAuthenticated(false);
      }
    } else {
      if (!valid) {
        setIsAuthenticated(false);
        if (expired) {
          router.replace("/admin/login?reason=expired");
        } else {
          router.replace("/admin/login");
        }
      } else {
        setIsAuthenticated(true);
      }
    }
  }, [pathname, isLoginPage, router, checkAuth]);

  // Periodic check for inactivity timeout while tab is open
  useEffect(() => {
    if (isLoginPage) return;

    // Check every 15 seconds whether 3 hours of inactivity has elapsed
    const interval = setInterval(() => {
      const session = getAdminSession();
      if (!session) {
        setIsAuthenticated(false);
        router.replace("/admin/login");
        return;
      }
      const now = Date.now();
      if (now - session.lastActive > THREE_HOURS_MS) {
        clearAdminSession();
        setIsAuthenticated(false);
        router.replace("/admin/login?reason=expired");
      }
    }, 15000);

    // Track user interaction to update lastActive
    let lastTracked = Date.now();
    const handleActivity = () => {
      const now = Date.now();
      if (now - lastTracked > 30000) {
        lastTracked = now;
        const session = getAdminSession();
        if (session) {
          if (now - session.lastActive <= THREE_HOURS_MS) {
            session.lastActive = now;
            try {
              localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
            } catch {}
          } else {
            clearAdminSession();
            setIsAuthenticated(false);
            router.replace("/admin/login?reason=expired");
          }
        }
      }
    };

    window.addEventListener("mousemove", handleActivity, { passive: true });
    window.addEventListener("keydown", handleActivity, { passive: true });
    window.addEventListener("click", handleActivity, { passive: true });
    window.addEventListener("scroll", handleActivity, { passive: true });

    return () => {
      clearInterval(interval);
      window.removeEventListener("mousemove", handleActivity);
      window.removeEventListener("keydown", handleActivity);
      window.removeEventListener("click", handleActivity);
      window.removeEventListener("scroll", handleActivity);
    };
  }, [isLoginPage, router]);

  // On the login page, render children directly without admin sidebar/header
  if (isLoginPage) {
    return <>{children}</>;
  }

  // Loading indicator while checking authentication status
  if (isAuthenticated === null || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-3 border-brand-gold/30 border-t-brand-gold rounded-full animate-spin mb-4" />
        <p className="text-brand-gold text-xs uppercase tracking-widest font-semibold">
          Verifying Admin Session...
        </p>
      </div>
    );
  }

  // Authenticated view with sidebar and header
  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Sidebar */}
      <AdminSidebar />
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 shrink-0 shadow-sm z-10">
          <div className="font-semibold text-lg text-gray-800">Admin Dashboard</div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-brand-gold flex items-center justify-center text-brand-dark font-bold text-sm shadow-sm">
                A
              </div>
              <div className="flex flex-col text-left">
                <span className="text-xs font-semibold text-gray-900 leading-none">Administrator</span>
                <span className="text-[11px] text-gray-500 font-mono mt-0.5">admin1234@gmail.com</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main scrollable content area */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
