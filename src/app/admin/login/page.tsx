"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ShieldCheck, Loader2, LogOut } from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { adminApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { clearAdminActivity, touchAdminActivity } from "../AdminAuthGuard";

const PENDING_AUTH_KEY = "naveen_pending_auth";

function GoogleIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

const REASON_MESSAGES: Record<string, { title: string; body: string; tone: "amber" | "red" }> = {
  expired: {
    title: "Session Expired",
    body: "Your admin session expired after 3 hours of inactivity. Please sign in again with Google.",
    tone: "amber",
  },
  unauthorized: {
    title: "Access Denied",
    body: "This Google account is not authorized to open the Admin Panel. Only the single configured admin email is allowed.",
    tone: "red",
  },
  locked: {
    title: "Admin Panel Locked",
    body: "No authorized admin email is currently set, so no account can open the Admin Panel.",
    tone: "red",
  },
  changed: {
    title: "Admin Email Updated",
    body: "The authorized admin email was changed. Please sign in using the new authorized Google account.",
    tone: "amber",
  },
  removed: {
    title: "Admin Email Removed",
    body: "The authorized admin email was removed. No email can open the Admin Panel until a new email is configured.",
    tone: "amber",
  },
};

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, logout } = useAuth();
  const reason = searchParams.get("reason") || "";
  const urlError = searchParams.get("error") || "";

  const [error, setError] = useState(urlError);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    const checkExistingSession = async () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("naveen_token") : null;
      if (!token) {
        if (active) setIsCheckingSession(false);
        return;
      }

      try {
        const res = await adminApi.verifyAdmin();
        if (active && res?.authorized) {
          touchAdminActivity();
          router.replace("/admin");
          return;
        }
      } catch {
        // User either isn't the authorized admin or token expired; stay on login page
      } finally {
        if (active) setIsCheckingSession(false);
      }
    };

    checkExistingSession();
    return () => {
      active = false;
    };
  }, [router]);

  const handleGoogleSignIn = async () => {
    setError("");
    const supabase = getSupabaseClient();
    if (!supabase || !isSupabaseConfigured) {
      setError(
        "Supabase Google login is not configured yet. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment."
      );
      return;
    }

    setIsLoading(true);
    try {
      sessionStorage.setItem(
        PENDING_AUTH_KEY,
        JSON.stringify({
          next: "/admin",
          intent: "admin",
        })
      );

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (oauthError) {
        setError(oauthError.message || "Could not start Google sign-in. Please try again.");
        setIsLoading(false);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to connect to authentication service.");
      setIsLoading(false);
    }
  };

  const reasonNotice = REASON_MESSAGES[reason];

  if (isCheckingSession) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-brand-gold">
        <Loader2 className="w-8 h-8 animate-spin mb-3" />
        <p className="text-xs uppercase tracking-widest font-semibold">Checking Session...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md bg-brand-dark/90 border border-brand-gold/30 rounded-2xl p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-brand-gold/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-brand-gold/10 rounded-full blur-3xl pointer-events-none" />

      <div className="text-center mb-8 relative">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-brand-gold/10 border border-brand-gold/40 text-brand-gold mb-3 shadow-inner">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-serif tracking-widest text-white uppercase">
          NAVEEN <span className="text-brand-gold">ADMIN</span>
        </h1>
        <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider font-light">
          Single-Email Secured Portal
        </p>
      </div>

      {reasonNotice && (
        <div
          className={`mb-6 p-3.5 rounded-lg flex items-start gap-3 text-xs border ${
            reasonNotice.tone === "amber"
              ? "bg-amber-500/10 border-amber-500/30 text-amber-200"
              : "bg-red-500/10 border-red-500/30 text-red-200"
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block mb-0.5">{reasonNotice.title}</span>
            {reasonNotice.body}
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 p-3.5 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start gap-3 text-red-200 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {user?.email && (
        <div className="mb-6 p-3.5 bg-white/5 border border-brand-gold/20 rounded-lg text-xs text-gray-300 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] uppercase tracking-wider text-gray-400 block">
              Currently signed in as
            </span>
            <span className="font-mono text-white truncate block">{user.email}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              clearAdminActivity();
              logout();
            }}
            className="text-gray-300 hover:text-white flex items-center gap-1 text-[11px] shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      )}

      <div className="space-y-4 relative">
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="w-full bg-gradient-to-r from-brand-gold via-brand-gold-light to-brand-gold text-brand-dark font-bold text-xs uppercase tracking-widest py-3.5 px-4 rounded-lg hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-3 shadow-lg shadow-brand-gold/10 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Redirecting to Google...</span>
            </>
          ) : (
            <>
              <GoogleIcon />
              <span>Continue with Google</span>
            </>
          )}
        </button>

        <p className="text-[11px] text-gray-400 text-center leading-relaxed">
          Only the single authorized Google email can access the Admin Panel. You can change or remove it inside <span className="text-brand-gold">Settings</span> after signing in.
        </p>
      </div>

      <div className="mt-8 pt-4 border-t border-brand-gold/15 text-center">
        <p className="text-[11px] text-gray-400">
          Auto-logout after 3 hours of inactivity • Single admin email enforced server-side
        </p>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-brand-darker via-brand-dark to-brand-darker flex items-center justify-center p-4">
      <Suspense
        fallback={
          <div className="text-brand-gold text-xs uppercase tracking-widest font-semibold animate-pulse">
            Loading Admin Portal...
          </div>
        }
      >
        <AdminLoginForm />
      </Suspense>
    </div>
  );
}
