"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { CheckCircle2 } from "lucide-react";

export default function LoginPage() {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [name, setName] = useState(""); // Optional name for first time
  
  const { login } = useAuth();
  const router = useRouter();

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || phone.length < 10) {
      alert("Please enter a valid phone number");
      return;
    }
    // Simulate sending OTP
    setOtpSent(true);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) {
      alert("Please enter the OTP");
      return;
    }

    // Simulate authentication
    login(phone, name || "Customer");
    router.push("/profile");
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-brand-dark px-4 py-12">
      <div className="w-full max-w-md bg-brand-light/30 border border-brand-gold/30 p-8 shadow-2xl">
        <h2 className="text-2xl font-serif text-brand-gold text-center mb-8 tracking-widest uppercase">
          Login with Phone
        </h2>

        {!otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-6">
            <div>
              <label className="block text-xs uppercase tracking-wider text-brand-gold-light mb-2">Phone Number</label>
              <div className="flex bg-brand-dark border border-brand-gold/20 focus-within:border-brand-gold transition-colors">
                <span className="flex items-center justify-center px-4 border-r border-brand-gold/20 text-gray-400">
                  +91
                </span>
                <input 
                  type="tel" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-transparent text-white px-4 py-3 outline-none"
                  placeholder="Enter 10-digit number"
                  maxLength={10}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-brand-gold-light mb-2">Full Name (Optional)</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-brand-dark border border-brand-gold/20 text-white px-4 py-3 outline-none focus:border-brand-gold transition-colors"
                placeholder="E.g. Priya Singh"
              />
            </div>

            <button 
              type="submit"
              className="w-full bg-brand-gold text-brand-dark font-bold uppercase tracking-widest py-3 hover:bg-brand-gold-light transition-colors"
            >
              Send OTP
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-6">
            <div className="bg-brand-gold/10 border border-brand-gold/30 p-4 mb-6 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-brand-gold shrink-0 mt-0.5" />
              <p className="text-sm text-gray-300">OTP sent to +91 {phone}. For this demo, enter any 4 digits to proceed.</p>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-brand-gold-light mb-2">Enter OTP</label>
              <input 
                type="text" 
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-brand-dark border border-brand-gold/20 text-white px-4 py-3 outline-none focus:border-brand-gold transition-colors tracking-[1em] text-center text-lg"
                placeholder="••••"
                maxLength={4}
                required
              />
            </div>

            <button 
              type="submit"
              className="w-full bg-brand-gold text-brand-dark font-bold uppercase tracking-widest py-3 hover:bg-brand-gold-light transition-colors"
            >
              Verify & Log In
            </button>
            
            <div className="text-center mt-4">
              <button 
                type="button" 
                onClick={() => setOtpSent(false)}
                className="text-xs text-gray-400 hover:text-brand-gold transition-colors underline"
              >
                Change Phone Number
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
