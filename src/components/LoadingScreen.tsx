"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface LoadingScreenProps {
  message?: string;
  fullScreen?: boolean;
  showSlowHint?: boolean;
}

export default function LoadingScreen({
  message = "Loading collection...",
  fullScreen = false,
  showSlowHint = true,
}: LoadingScreenProps) {
  const [statusText, setStatusText] = useState(message);

  useEffect(() => {
    setStatusText(message);
    if (!showSlowHint) return;

    const timer1 = setTimeout(() => {
      setStatusText("Preparing your experience, thank you for your patience...");
    }, 4500);

    const timer2 = setTimeout(() => {
      setStatusText("Connecting to our store servers — almost ready...");
    }, 12000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [message, showSlowHint]);

  const containerClasses = fullScreen
    ? "fixed inset-0 z-[9990] flex flex-col items-center justify-center bg-brand-dark px-6 select-none overflow-hidden"
    : "relative min-h-[70vh] w-full flex flex-col items-center justify-center bg-brand-dark px-6 py-16 select-none overflow-hidden";

  return (
    <div className={containerClasses} role="status" aria-live="polite" aria-busy="true">
      {/* Subtle ambient gold glow */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="w-72 h-72 md:w-96 md:h-96 rounded-full bg-brand-gold/10 blur-3xl" />
      </div>

      {/* Centered framed emblem matching luxury dark/gold theme */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        {/* Rotating delicate gold ring + Naveen star emblem */}
        <div className="relative w-20 h-20 flex items-center justify-center mb-6">
          <div className="absolute inset-0 rounded-full border border-brand-gold/20" />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border-t-2 border-r border-brand-gold border-b-transparent border-l-transparent"
          />
          <motion.div
            animate={{ opacity: [0.7, 1, 0.7], scale: [0.95, 1.04, 0.95] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            className="text-brand-gold"
          >
            <svg
              width="34"
              height="34"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" />
            </svg>
          </motion.div>
        </div>

        {/* Brand wordmark */}
        <h2 className="text-2xl md:text-3xl font-serif text-brand-gold tracking-[0.28em] font-medium">
          NAVEEN
        </h2>
        <p className="mt-2 text-[10px] md:text-[11px] tracking-[0.3em] text-brand-gold-light/90 uppercase font-light">
          Lehenga, Suit and Sarees
        </p>

        {/* Shimmering gold progress bar */}
        <div className="mt-7 w-48 md:w-56 h-[2px] bg-brand-light rounded-full overflow-hidden relative">
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: "200%" }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-brand-gold-light to-transparent"
          />
        </div>

        {/* Status message (gracefully transitions if backend takes longer to wake up) */}
        <div className="mt-5 min-h-[1.25rem] flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={statusText}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.3 }}
              className="text-xs tracking-wider text-gray-300/90 font-light"
            >
              {statusText}
            </motion.p>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
