"use client";

import Image from "next/image";
import { useEffect, useState, type ChangeEvent } from "react";
import { paymentQrApi } from "@/lib/api";
import { defaultPaymentQr, type PaymentQr } from "@/lib/paymentQr";

function readImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the QR image."));
    reader.onerror = () => reject(new Error("Could not read the QR image."));
    reader.readAsDataURL(file);
  });
}

export default function PaymentQrSettings() {
  const [currentQr, setCurrentQr] = useState<PaymentQr | null>(null);
  const [preview, setPreview] = useState<PaymentQr | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    paymentQrApi.get().then(
      ({ qr }) => {
        if (!active) return;
        setCurrentQr(qr ?? defaultPaymentQr);
        setLoading(false);
      },
      (error: unknown) => {
        if (!active) return;
        setError(error instanceof Error ? error.message : "Could not load the payment QR.");
        setLoading(false);
      },
    );
    return () => { active = false; };
  }, []);

  const previewImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setPreview(null);
    setError("");
    setSuccess("");
    if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 512 * 1024) {
      setError("Choose a PNG or JPEG QR image up to 512 KB.");
      return;
    }

    setBusy(true);
    try {
      const { qr } = await paymentQrApi.preview(await readImage(file));
      setPreview(qr);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not read the payment QR.");
    } finally {
      setBusy(false);
    }
  };

  const replaceQr = async () => {
    if (!preview || busy) return;
    setBusy(true);
    setError("");
    try {
      const { qr } = await paymentQrApi.replace(preview.imageUrl);
      setCurrentQr(qr);
      setPreview(null);
      setSuccess("Payment QR updated for new checkouts.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the payment QR.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-100 px-6 py-4">
        <h2 className="text-lg font-bold text-gray-900">UPI Payment QR</h2>
        <p className="mt-1 text-sm text-gray-500">Customers scan this QR at checkout and enter the order amount.</p>
      </div>
      <div className="space-y-5 p-6">
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}
        {loading && <p role="status" className="text-sm text-gray-500">Loading current QR…</p>}
        {currentQr && (
          <div className="flex flex-wrap items-center gap-4">
            <Image src={currentQr.imageUrl} alt="Current checkout payment QR" width={128} height={128} unoptimized className="h-auto rounded-lg border border-gray-200" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-gray-900">Current recipient</p>
              <p className="text-gray-700">{currentQr.payeeName}</p>
              {currentQr.payeeUpiId && <p className="break-all font-mono text-gray-600">{currentQr.payeeUpiId}</p>}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="payment-qr-image" className="block text-sm font-medium text-gray-800">Choose a replacement QR</label>
          <input
            id="payment-qr-image"
            type="file"
            accept="image/png,image/jpeg"
            disabled={loading || busy}
            onChange={previewImage}
            className="mt-2 block w-full rounded-lg border border-gray-200 text-sm text-gray-600 file:mr-3 file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:font-medium file:text-gray-800 disabled:opacity-60"
          />
          <p className="mt-2 text-xs text-gray-500">PNG or JPEG, up to 512 KB. Use a reusable UPI QR with no fixed amount.</p>
        </div>

        {preview && (
          <div className="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <div className="flex flex-wrap items-center gap-4">
              <Image src={preview.imageUrl} alt="Replacement payment QR preview" width={128} height={128} unoptimized className="h-auto rounded-lg border border-gray-200" />
              <div className="min-w-0 space-y-1 text-sm">
                <p className="font-semibold text-gray-900">Replacement recipient</p>
                <p className="text-gray-700">{preview.payeeName}</p>
                <p className="break-all font-mono text-gray-600">{preview.payeeUpiId}</p>
              </div>
            </div>
            <p className="text-sm text-gray-700">Check that this recipient is the store’s payment account before replacing the current QR.</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy} onClick={replaceQr} className="rounded-lg bg-brand-dark px-4 py-2 text-sm font-semibold text-brand-gold disabled:opacity-50">
                {busy ? "Saving…" : "Replace Payment QR"}
              </button>
              <button type="button" disabled={busy} onClick={() => { setPreview(null); setError(""); }} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 disabled:opacity-50">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
