"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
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

function LoginForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/profile";
  const urlError = searchParams.get("error");

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState(urlError || "");
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedPhone = phone.trim();
    const trimmedName = name.trim();

    if (trimmedPhone && !INDIAN_PHONE_REGEX.test(trimmedPhone)) {
      setError("Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !isSupabaseConfigured) {
      setError(
        "Supabase Google login is not configured yet. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment."
      );
      return;
    }

    setIsLoading(true);

    try {
      const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/profile";
      sessionStorage.setItem(
        PENDING_AUTH_KEY,
        JSON.stringify({
          phone: trimmedPhone ? `+91${trimmedPhone}` : "",
          name: trimmedName,
          next: safeNext,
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
      const message = err instanceof Error ? err.message : "Failed to connect to Supabase authentication.";
      setError(message);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-brand-dark px-4 py-12">
      <div className="w-full max-w-md bg-brand-light/30 border border-brand-gold/30 p-8 shadow-2xl">
        <h2 className="text-2xl font-serif text-brand-gold text-center mb-2 tracking-widest uppercase">
          Login with Google
        </h2>
        <p className="text-xs text-gray-400 text-center mb-8 tracking-wide">
          Enter your phone number for order &amp; delivery updates, then continue securely with Google.
        </p>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-400/40 p-3.5 flex items-start gap-2.5 text-red-200 text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleGoogleLogin} className="space-y-6">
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
                  if (error) setError("");
                }}
                className="w-full bg-transparent text-white px-4 py-3 outline-none"
                placeholder="Enter 10-digit number"
                maxLength={10}
                inputMode="numeric"
              />
            </div>
            <p className="text-[11px] text-gray-500 mt-1.5">
              Already registered? Leave blank to sign in with your saved number.
            </p>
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
            disabled={isLoading}
            className="w-full bg-brand-gold text-brand-dark font-bold uppercase tracking-widest py-3 px-4 hover:bg-brand-gold-light transition-colors flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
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
        </form>

        <div className="mt-6 pt-5 border-t border-brand-gold/15 flex items-center justify-center gap-2 text-[11px] text-gray-400">
          <ShieldCheck className="w-4 h-4 text-brand-gold shrink-0" />
          <span>Secured</span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center bg-brand-dark">
          <Loader2 className="w-8 h-8 text-brand-gold animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
