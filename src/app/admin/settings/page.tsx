"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, ShieldCheck, Trash2, Mail } from "lucide-react";
import { adminApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { clearAdminActivity } from "../AdminAuthGuard";
import PaymentQrSettings from "./PaymentQrSettings";

export default function AdminSettings() {
  const router = useRouter();
  const { logout } = useAuth();

  const [currentEmail, setCurrentEmail] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loadingEmail, setLoadingEmail] = useState(true);
  const [emailError, setEmailError] = useState("");
  const [emailSuccess, setEmailSuccess] = useState("");

  const [newEmail, setNewEmail] = useState("");
  const [confirmChange, setConfirmChange] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const loadAdminEmail = async () => {
      try {
        setLoadingEmail(true);
        setEmailError("");
        const data = await adminApi.getAdminEmail();
        if (!active) return;
        setCurrentEmail(data.allowedEmail || null);
        setUpdatedAt(data.updatedAt || null);
      } catch (err) {
        if (!active) return;
        setEmailError(
          err instanceof Error ? err.message : "Failed to load authorized admin email."
        );
      } finally {
        if (active) setLoadingEmail(false);
      }
    };

    loadAdminEmail();
    return () => {
      active = false;
    };
  }, []);

  const handleRequestChange = (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError("");
    setEmailSuccess("");
    const cleaned = newEmail.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setEmailError("Please enter a valid email address.");
      return;
    }
    if (cleaned === currentEmail) {
      setEmailError("That email is already the authorized admin email.");
      return;
    }
    setConfirmRemove(false);
    setConfirmChange(true);
  };

  const handleConfirmChange = async () => {
    const cleaned = newEmail.trim().toLowerCase();
    setIsSubmitting(true);
    setEmailError("");
    setEmailSuccess("");

    try {
      const result = await adminApi.updateAdminEmail(cleaned);
      setConfirmChange(false);
      setNewEmail("");
      if (result.selfChanged) {
        clearAdminActivity();
        logout();
        router.replace("/admin/login?reason=changed");
        return;
      }
      setCurrentEmail(result.allowedEmail);
      setUpdatedAt(result.updatedAt || null);
      setEmailSuccess(`Authorized admin email updated to ${result.allowedEmail}.`);
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : "Failed to update admin email.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmRemove = async () => {
    setIsSubmitting(true);
    setEmailError("");
    setEmailSuccess("");

    try {
      await adminApi.removeAdminEmail();
      setConfirmRemove(false);
      clearAdminActivity();
      logout();
      router.replace("/admin/login?reason=removed");
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : "Failed to remove admin email.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl pb-20 space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      {/* Admin Access Control — Single Authorized Email */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-brand-dark text-brand-gold flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Admin Access Email</h2>
            <p className="text-sm text-gray-500">
              Only this single Google email can sign in and open the Admin Panel. No other email is permitted.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {emailError && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{emailError}</span>
            </div>
          )}

          {emailSuccess && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{emailSuccess}</span>
            </div>
          )}

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs font-medium uppercase tracking-wider text-gray-500 block">
                Current Authorized Email
              </span>
              {loadingEmail ? (
                <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading...</span>
                </div>
              ) : (
                <>
                  <span className="font-mono text-sm font-semibold text-gray-900 break-all mt-1 block">
                    {currentEmail || "None (Admin Panel Locked)"}
                  </span>
                  {updatedAt && (
                    <span className="text-xs text-gray-400 mt-0.5 block">
                      Last updated: {new Date(updatedAt).toLocaleString()}
                    </span>
                  )}
                </>
              )}
            </div>

            {currentEmail && (
              <button
                type="button"
                disabled={isSubmitting || loadingEmail}
                onClick={() => {
                  setConfirmChange(false);
                  setConfirmRemove(true);
                  setEmailError("");
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-red-700 bg-white hover:bg-red-50 text-sm font-medium transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Remove Email
              </button>
            )}
          </div>

          {confirmRemove && (
            <div className="p-4 rounded-lg bg-red-50 border border-red-200 space-y-3">
              <div className="flex items-start gap-2.5 text-red-800 text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Lock the Admin Panel?</p>
                  <p className="text-xs mt-1 text-red-700">
                    Removing <span className="font-mono font-semibold">{currentEmail}</span> immediately signs you out and locks the Admin Panel so <strong>no email can open it</strong> until a new email is configured in <code className="font-mono">ADMIN_ALLOWED_EMAIL</code> (or directly in the database).
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmRemove}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold uppercase tracking-wider hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Yes, Remove &amp; Lock
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setConfirmRemove(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-xs font-semibold uppercase tracking-wider hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleRequestChange} className="space-y-3 pt-2 border-t border-gray-100">
            <label className="block text-sm font-medium text-gray-700">
              Change Authorized Admin Email
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => {
                    setNewEmail(e.target.value);
                    if (confirmChange) setConfirmChange(false);
                    if (emailError) setEmailError("");
                  }}
                  placeholder="new-admin@gmail.com"
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50 text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting || loadingEmail}
                className="bg-brand-dark text-brand-gold px-5 py-2 rounded-lg text-sm font-medium hover:bg-black transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
              >
                Change Email
              </button>
            </div>
            <p className="text-xs text-gray-500">
              Changing this email immediately transfers exclusive admin access to the new Google account and signs out the current email.
            </p>
          </form>

          {confirmChange && (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 space-y-3">
              <div className="flex items-start gap-2.5 text-amber-900 text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <p className="font-semibold">Confirm Admin Email Transfer</p>
                  <p className="text-xs mt-1 text-amber-800">
                    Transfer exclusive admin access from{" "}
                    <span className="font-mono font-semibold">{currentEmail}</span> to{" "}
                    <span className="font-mono font-semibold">{newEmail.trim().toLowerCase()}</span>?
                    You will be signed out immediately and only the new email will be able to open the Admin Panel.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmChange}
                  className="px-4 py-2 rounded-lg bg-brand-dark text-brand-gold text-xs font-semibold uppercase tracking-wider hover:bg-black transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Change
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setConfirmChange(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-xs font-semibold uppercase tracking-wider hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <PaymentQrSettings />

      {/* Store Information */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">Store Information</h2>
          <p className="text-sm text-gray-500">Update your store details and contact info.</p>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Store Name</label>
            <input type="text" defaultValue="Naveen Lehenga, Suit and Sarees" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input type="email" defaultValue="contact@naveen.com" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <input type="tel" defaultValue="+91 98765 43210" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Store Address</label>
            <textarea rows={3} defaultValue="123 Fashion Street, New Delhi, India 110001" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50 resize-none" />
          </div>
        </div>
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button className="bg-brand-dark text-brand-gold px-6 py-2 rounded-lg font-medium hover:bg-black transition-colors">
            Save Changes
          </button>
        </div>
      </div>

      {/* Preferences */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">Preferences</h2>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
            <select className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50">
              <option>INR (₹)</option>
              <option>USD ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tax Rate (%)</label>
            <input type="number" defaultValue="18" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50" />
          </div>
        </div>
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button className="bg-brand-dark text-brand-gold px-6 py-2 rounded-lg font-medium hover:bg-black transition-colors">
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
