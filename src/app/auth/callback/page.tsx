"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";
import { userApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
const PENDING_AUTH_KEY = "naveen_pending_auth";

type PendingAuth = {
  phone?: string;
  name?: string;
  next?: string;
  intent?: "admin" | "customer";
};

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuthSession } = useAuth();
  const hasRunRef = useRef(false);

  const [status, setStatus] = useState<"loading" | "needs_phone" | "error">("loading");
  const [message, setMessage] = useState("Completing Google sign-in...");
  const [accessToken, setAccessToken] = useState("");
  const [nextPath, setNextPath] = useState("/profile");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    const completeAuth = async () => {
      const oauthError = searchParams.get("error_description") || searchParams.get("error");
      if (oauthError) {
        setStatus("error");
        setMessage(oauthError);
        return;
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        setStatus("error");
        setMessage("Supabase is not configured. Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.");
        return;
      }

      let pending: PendingAuth = {};
      try {
        const raw = sessionStorage.getItem(PENDING_AUTH_KEY);
        if (raw) pending = JSON.parse(raw);
      } catch {
        pending = {};
      }

      const safeNext =
        pending.next && pending.next.startsWith("/") && !pending.next.startsWith("//")
          ? pending.next
          : "/profile";
      setNextPath(safeNext);

      try {
        // 1. Check for existing session (Supabase detectSessionInUrl may already have exchanged the code)
        let { data: sessionData } = await supabase.auth.getSession();
        let session = sessionData.session;

        // 2. Exchange PKCE authorization code if session isn't ready yet
        const code = searchParams.get("code");
        if (!session && code) {
          const { data: exchangeData, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            throw new Error(exchangeError.message || "Failed to verify Google sign-in session.");
          }
          session = exchangeData.session;
        }

        if (!session?.access_token) {
          throw new Error("Google sign-in session not found. Please try signing in again.");
        }

        setAccessToken(session.access_token);
        const sbName = session.user.user_metadata?.full_name || session.user.user_metadata?.name || "";
        const initialName = pending.name || sbName;
        setName(initialName);

        // 3. Exchange Supabase session token with user-service for our shared JWT + profile sync
        const result = await userApi.googleAuth({
          accessToken: session.access_token,
          phone: pending.phone || undefined,
          name: initialName || undefined,
        });

        const isAdminIntent = pending.intent === "admin" || safeNext.startsWith("/admin");
        const profile = result.user || {};
        const isAuthorizedAdmin = Boolean(
          result.isAdmin || profile.role === "superadmin" || profile.role === "admin"
        );

        if (isAdminIntent) {
          setAuthSession(
            {
              id: String(profile.id || session.user.id),
              name: profile.name || initialName || "Admin",
              phone: profile.phone || pending.phone || "",
              email: profile.email || session.user.email || "",
              avatar: profile.avatar || session.user.user_metadata?.avatar_url || "",
              role: profile.role || "customer",
            },
            result.token
          );
          sessionStorage.removeItem(PENDING_AUTH_KEY);

          if (!isAuthorizedAdmin) {
            router.replace("/admin/login?reason=unauthorized");
            return;
          }

          router.replace(safeNext);
          return;
        }

        if (result.needsPhone) {
          setStatus("needs_phone");
          setMessage("Almost done! Add your 10-digit phone number for order & delivery updates.");
          return;
        }

        setAuthSession(
          {
            id: String(profile.id || session.user.id),
            name: profile.name || initialName || "Customer",
            phone: profile.phone || pending.phone || "",
            email: profile.email || session.user.email || "",
            avatar: profile.avatar || session.user.user_metadata?.avatar_url || "",
            role: profile.role || "customer",
          },
          result.token
        );

        sessionStorage.removeItem(PENDING_AUTH_KEY);
        router.replace(safeNext);
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : "Authentication failed. Please try again.";
        setStatus("error");
        setMessage(errMsg);
      }
    };

    completeAuth();
  }, [router, searchParams, setAuthSession]);

  const handleCompletePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const cleanedPhone = phone.trim();
    if (!INDIAN_PHONE_REGEX.test(cleanedPhone)) {
      setFormError("Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.");
      return;
    }

    setIsSaving(true);
    try {
      const normalizedPhone = `+91${cleanedPhone}`;
      const result = await userApi.googleAuth({
        accessToken,
        phone: normalizedPhone,
        name: name.trim() || undefined,
      });

      const profile = result.user || {};
      setAuthSession(
        {
          id: String(profile.id || ""),
          name: profile.name || name.trim() || "Customer",
          phone: profile.phone || normalizedPhone,
          email: profile.email || "",
          avatar: profile.avatar || "",
          role: profile.role || "customer",
        },
        result.token
      );

      sessionStorage.removeItem(PENDING_AUTH_KEY);
      router.replace(nextPath);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Could not save your phone number. Please try again.";
      setFormError(errMsg);
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-brand-dark px-4 py-12">
      <div className="w-full max-w-md bg-brand-light/30 border border-brand-gold/30 p-8 shadow-2xl">
        {status === "loading" && (
          <div className="flex flex-col items-center text-center py-6 space-y-4">
            <Loader2 className="w-10 h-10 text-brand-gold animate-spin" />
            <h2 className="text-xl font-serif text-brand-gold tracking-widest uppercase">
              Signing You In
            </h2>
            <p className="text-xs text-gray-400">{message}</p>
          </div>
        )}

        {status === "needs_phone" && (
          <div>
            <div className="flex items-center justify-center gap-2 text-brand-gold mb-3">
              <CheckCircle2 className="w-5 h-5" />
              <span className="text-xs uppercase tracking-widest font-semibold">Google Verified</span>
            </div>
            <h2 className="text-2xl font-serif text-brand-gold text-center mb-2 tracking-widest uppercase">
              Add Phone Number
            </h2>
            <p className="text-xs text-gray-400 text-center mb-6">{message}</p>

            {formError && (
              <div className="mb-5 bg-red-500/10 border border-red-400/40 p-3 flex items-start gap-2 text-red-200 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCompletePhone} className="space-y-5">
              <div>
                <label className="block text-xs uppercase tracking-wider text-brand-gold-light mb-2">
                  Phone Number
                </label>
                <div className="flex bg-brand-dark border border-brand-gold/20 focus-within:border-brand-gold transition-colors">
                  <span className="flex items-center justify-center px-4 border-r border-brand-gold/20 text-gray-400">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                      if (formError) setFormError("");
                    }}
                    className="w-full bg-transparent text-white px-4 py-3 outline-none"
                    placeholder="Enter 10-digit number"
                    maxLength={10}
                    inputMode="numeric"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-brand-gold-light mb-2">
                  Full Name (Optional)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-brand-dark border border-brand-gold/20 text-white px-4 py-3 outline-none focus:border-brand-gold transition-colors"
                  placeholder="E.g. Priya Singh"
                  maxLength={100}
                />
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full bg-brand-gold text-brand-dark font-bold uppercase tracking-widest py-3 hover:bg-brand-gold-light transition-colors flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save &amp; Continue</span>
                )}
              </button>
            </form>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center text-center py-4 space-y-5">
            <AlertCircle className="w-10 h-10 text-red-400" />
            <h2 className="text-xl font-serif text-white tracking-widest uppercase">
              Sign-In Failed
            </h2>
            <p className="text-xs text-red-200 leading-relaxed">{message}</p>
            <Link
              href="/login"
              className="w-full bg-brand-gold text-brand-dark font-bold uppercase tracking-widest py-3 text-center hover:bg-brand-gold-light transition-colors"
            >
              Back to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center bg-brand-dark">
          <Loader2 className="w-8 h-8 text-brand-gold animate-spin" />
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}
