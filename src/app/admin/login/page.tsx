"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, Eye, EyeOff, AlertTriangle, ShieldCheck, ArrowRight } from "lucide-react";
import { saveAdminSession, getAdminSession, ALLOWED_ADMIN_EMAIL } from "../AdminAuthGuard";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isExpired = searchParams.get("reason") === "expired";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // If already authenticated and active within 3 hours, redirect to dashboard
  useEffect(() => {
    const session = getAdminSession();
    if (session && Date.now() - session.lastActive <= 3 * 60 * 60 * 1000) {
      router.replace("/admin");
    }
  }, [router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError("Please fill in both email and password.");
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      // Strictly only ALLOWED_ADMIN_EMAIL can log in
      if (cleanEmail !== ALLOWED_ADMIN_EMAIL) {
        setError(`Access denied. Only authorized admin (${ALLOWED_ADMIN_EMAIL}) is permitted to log in.`);
        setIsLoading(false);
        return;
      }

      // Hardcoded password validation
      if (password !== "admin12345") {
        setError("Invalid password. Please verify your credentials and try again.");
        setIsLoading(false);
        return;
      }

      // Successful authentication
      saveAdminSession(cleanEmail);
      router.replace("/admin");
    }, 400);
  };

  return (
    <div className="w-full max-w-md bg-brand-dark/90 border border-brand-gold/30 rounded-2xl p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden">
      {/* Subtle gold decorative glow */}
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-brand-gold/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-brand-gold/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header & Logo */}
      <div className="text-center mb-8 relative">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-brand-gold/10 border border-brand-gold/40 text-brand-gold mb-3 shadow-inner">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-serif tracking-widest text-white uppercase">
          NAVEEN <span className="text-brand-gold">ADMIN</span>
        </h1>
        <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider font-light">
          Secured Administrative Portal
        </p>
      </div>

      {/* Inactivity Session Expiry Notice */}
      {isExpired && (
        <div className="mb-6 p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-lg flex items-start gap-3 text-amber-300 text-xs animate-in fade-in">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block mb-0.5">Session Expired</span>
            Your admin session expired after 3 hours of inactivity. Please enter your credentials to log in again.
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-3.5 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start gap-3 text-red-300 text-xs animate-in fade-in">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="space-y-5 relative">
        {/* Email Field */}
        <div>
          <label className="block text-xs uppercase tracking-wider text-gray-300 font-medium mb-1.5">
            Admin Gmail ID
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-brand-gold absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError("");
              }}
              placeholder="admin1234@gmail.com"
              autoComplete="username"
              required
              className="w-full bg-brand-darker/90 border border-brand-gold/30 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-gold transition-colors"
            />
          </div>
          <p className="text-[11px] text-gray-400 mt-1">
            Authorized account: <span className="text-brand-gold font-mono">admin1234@gmail.com</span>
          </p>
        </div>

        {/* Password Field */}
        <div>
          <label className="block text-xs uppercase tracking-wider text-gray-300 font-medium mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-brand-gold absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              className="w-full bg-brand-darker/90 border border-brand-gold/30 rounded-lg pl-10 pr-11 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-gold transition-colors font-mono"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full mt-2 bg-gradient-to-r from-brand-gold via-brand-gold-light to-brand-gold text-brand-dark font-bold text-xs uppercase tracking-widest py-3 rounded-lg hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-gold/10 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-brand-dark border-t-transparent rounded-full animate-spin" />
              <span>Verifying...</span>
            </>
          ) : (
            <>
              <span>Sign In To Admin</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Footer Security Badge */}
      <div className="mt-8 pt-4 border-t border-brand-gold/15 text-center">
        <p className="text-[11px] text-gray-400">
          🔒 Auto-logout after 3 hours of inactivity • Single admin access
        </p>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-brand-darker via-brand-dark to-brand-darker flex items-center justify-center p-4">
      <Suspense fallback={
        <div className="text-brand-gold text-xs uppercase tracking-widest font-semibold animate-pulse">
          Loading Admin Portal...
        </div>
      }>
        <AdminLoginForm />
      </Suspense>
    </div>
  );
}
