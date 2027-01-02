"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import AdminSidebar from "./AdminSidebar";
import { adminApi, ApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const THREE_HOURS_MS = 3 * 60 * 60 * 1000;
export const ADMIN_LAST_ACTIVE_KEY = "naveen_admin_last_active";

export function touchAdminActivity() {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ADMIN_LAST_ACTIVE_KEY, String(Date.now()));
  } catch {}
}

export function clearAdminActivity() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(ADMIN_LAST_ACTIVE_KEY);
    localStorage.removeItem("naveen_admin_auth");
  } catch {}
}

function isInactiveExpired(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(ADMIN_LAST_ACTIVE_KEY);
    if (!raw) return false;
    const lastActive = Number(raw);
    if (!Number.isFinite(lastActive)) return false;
    return Date.now() - lastActive > THREE_HOURS_MS;
  } catch {
    return false;
  }
}

export default function AdminAuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, setAuthSession, logout } = useAuth();
  const isLoginPage = pathname === "/admin/login";
  const isCustomersPage = pathname === "/admin/customers";

  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [adminUser, setAdminUser] = useState<{
    name?: string;
    email?: string;
    avatar?: string;
  } | null>(null);
  const [verifyError, setVerifyError] = useState<string>("");
  const lastVerifiedRef = useRef<number>(0);

  const verifySession = useCallback(async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("naveen_token") : null;
    if (!token) {
      setIsAuthenticated(false);
      setAdminUser(null);
      router.replace("/admin/login");
      return;
    }

    if (isInactiveExpired()) {
      clearAdminActivity();
      logout();
      setIsAuthenticated(false);
      setAdminUser(null);
      router.replace("/admin/login?reason=expired");
      return;
    }

    try {
      setVerifyError("");
      // On a direct Customers visit, share the directory request with the data provider.
      const data = isCustomersPage && lastVerifiedRef.current === 0
        ? await adminApi.getCustomerSession()
        : await adminApi.verifyAdmin();
      if (localStorage.getItem("naveen_token") !== token) return;
      if (!data?.authorized || !data?.user?.email) {
        setIsAuthenticated(false);
        setAdminUser(null);
        router.replace("/admin/login?reason=unauthorized");
        return;
      }

      touchAdminActivity();
      lastVerifiedRef.current = Date.now();
      setAdminUser({
        name: data.user.name,
        email: data.user.email,
        avatar: data.user.avatar,
      });

      // Keep AuthContext synced with latest verified admin role
      if (user?.email !== data.user.email || user?.role !== data.user.role) {
        setAuthSession({
          id: data.user.id,
          name: data.user.name || "Administrator",
          phone: data.user.phone || "",
          email: data.user.email,
          avatar: data.user.avatar || "",
          role: data.user.role,
        });
      }

      setIsAuthenticated(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAdminActivity();
        logout();
        setIsAuthenticated(false);
        setAdminUser(null);
        router.replace("/admin/login");
        return;
      }
      if (err instanceof ApiError && err.status === 403) {
        setIsAuthenticated(false);
        setAdminUser(null);
        const locked = err.message.toLowerCase().includes("locked");
        router.replace(`/admin/login?reason=${locked ? "locked" : "unauthorized"}`);
        return;
      }
      setIsAuthenticated(false);
      setVerifyError(
        err instanceof Error
          ? err.message
          : "Unable to verify admin authorization. Please ensure backend services are running."
      );
    }
  }, [router, logout, setAuthSession, user?.email, user?.role, isCustomersPage]);

  useEffect(() => {
    if (isLoginPage) {
      setIsAuthenticated(false);
      return;
    }
    verifySession();
  }, [pathname, isLoginPage, verifySession]);

  // Periodic inactivity timeout + activity tracking
  useEffect(() => {
    if (isLoginPage || !isAuthenticated) return;

    const interval = setInterval(() => {
      const token = localStorage.getItem("naveen_token");
      if (!token) {
        clearAdminActivity();
        setIsAuthenticated(false);
        setAdminUser(null);
        router.replace("/admin/login");
        return;
      }
      if (isInactiveExpired()) {
        clearAdminActivity();
        logout();
        setIsAuthenticated(false);
        setAdminUser(null);
        router.replace("/admin/login?reason=expired");
        return;
      }
      // Re-verify against backend every 60s so changing/removing admin email revokes open tabs
      if (Date.now() - lastVerifiedRef.current > 60000) {
        verifySession();
      }
    }, 15000);

    let lastTracked = Date.now();
    const handleActivity = () => {
      const now = Date.now();
      if (now - lastTracked > 30000) {
        lastTracked = now;
        if (isInactiveExpired()) {
          clearAdminActivity();
          logout();
          setIsAuthenticated(false);
          setAdminUser(null);
          router.replace("/admin/login?reason=expired");
        } else {
          touchAdminActivity();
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
  }, [isLoginPage, isAuthenticated, router, logout, verifySession]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (verifyError) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center p-6 text-center">
        <p className="text-red-300 text-sm mb-4 max-w-md">{verifyError}</p>
        <div className="flex items-center gap-3">
          <button
            onClick={() => verifySession()}
            className="bg-brand-gold text-brand-dark font-semibold text-xs uppercase tracking-widest px-5 py-2.5 rounded-lg hover:bg-brand-gold-light transition-colors cursor-pointer"
          >
            Retry
          </button>
          <button
            onClick={() => router.replace("/admin/login")}
            className="border border-brand-gold/40 text-brand-gold text-xs uppercase tracking-widest px-5 py-2.5 rounded-lg hover:bg-brand-gold/10 transition-colors cursor-pointer"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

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

  const displayName = adminUser?.name || "Administrator";
  const displayEmail = adminUser?.email || "";
  const initial = (displayName[0] || displayEmail[0] || "A").toUpperCase();

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-900 font-sans">
      <AdminSidebar />

      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 shrink-0 shadow-sm z-10">
          <div className="font-semibold text-lg text-gray-800">Admin Dashboard</div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              {adminUser?.avatar ? (
                <img
                  src={adminUser.avatar}
                  alt={displayName}
                  className="w-8 h-8 rounded-full object-cover border border-brand-gold/40 shadow-sm"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-brand-gold flex items-center justify-center text-brand-dark font-bold text-sm shadow-sm">
                  {initial}
                </div>
              )}
              <div className="flex flex-col text-left">
                <span className="text-xs font-semibold text-gray-900 leading-none">{displayName}</span>
                <span className="text-[11px] text-gray-500 font-mono mt-0.5">{displayEmail}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
