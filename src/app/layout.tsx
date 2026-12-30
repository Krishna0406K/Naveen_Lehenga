import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SplashScreen from "@/components/SplashScreen";
import WhatsAppButton from "@/components/WhatsAppButton";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Naveen - Lehenga, Suit and Sarees",
  description: "Discover exquisite sarees, suits, lehengas and more.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        className={`${inter.variable} ${playfair.variable} font-sans antialiased flex flex-col min-h-screen bg-brand-dark text-white`}
      >
        <AuthProvider>
          <CartProvider>
            <SplashScreen />
            <Suspense fallback={<div>Loading header...</div>}>
              <Header />
            </Suspense>
            <main className="flex-grow">
              {children}
            </main>
          
          {/* Sticky WhatsApp Button */}
          <WhatsAppButton />
          
          <Footer />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
