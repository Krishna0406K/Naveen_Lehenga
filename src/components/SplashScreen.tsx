"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

export default function SplashScreen() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");
  const [isVisible, setIsVisible] = useState(!isAdmin);

  useEffect(() => {
    // Suppress completely on admin routes
    if (isAdmin) {
      setIsVisible(false);
      return;
    }

    // Automatically dismiss after 1.5s
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [isAdmin]);

  // Never render on admin routes
  if (isAdmin) {
    return null;
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="naveen-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.4, ease: "easeInOut" } }}
          onClick={() => setIsVisible(false)}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-brand-dark cursor-pointer select-none"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="flex flex-col items-center pointer-events-none"
          >
            <div className="text-brand-gold mb-3 flex justify-center">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" />
              </svg>
            </div>
            <h1 className="text-3xl md:text-4xl font-serif text-brand-gold tracking-[0.25em] text-center font-medium">
              NAVEEN
            </h1>
            <p className="mt-3 text-[11px] tracking-[0.3em] text-brand-gold-light uppercase text-center font-light">
              Lehenga, Suit and Sarees
            </p>
          </motion.div>

          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: "180px" }}
            transition={{ duration: 1.0, delay: 0.2, ease: "easeInOut" }}
            onAnimationComplete={() => {
              // Extra safety: dismiss shortly after line animation completes
              setTimeout(() => setIsVisible(false), 250);
            }}
            className="h-[1px] mt-6 bg-brand-gold/80 rounded-full pointer-events-none"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
