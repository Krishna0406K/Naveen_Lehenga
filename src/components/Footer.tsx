"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, Mail, Phone } from "lucide-react";

export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) {
    return null;
  }
  return (
    <footer className="bg-brand-darker border-t border-brand-gold/20 relative z-20">
      
      {/* Feature Strip */}
      <div className="border-b border-brand-gold/20">
        <div className="container mx-auto px-4 md:px-8 py-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4 text-brand-gold">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" /></svg>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Traditional Roots</h4>
              <p className="text-[10px] text-gray-400 tracking-wider">Modern Elegance</p>
            </div>
          </div>
          <div className="hidden md:block w-px h-8 bg-brand-gold/30"></div>
          <div className="flex items-center gap-4 text-brand-gold">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">100% Original</h4>
              <p className="text-[10px] text-gray-400 tracking-wider">Ethnic Wear</p>
            </div>
          </div>
          <div className="hidden md:block w-px h-8 bg-brand-gold/30"></div>
          <div className="flex items-center gap-4 text-brand-gold">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Secure Payment</h4>
              <p className="text-[10px] text-gray-400 tracking-wider">Safe & Reliable</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="container mx-auto px-4 md:px-8 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
        {/* Brand */}
        <div>
          <Link href="/" className="inline-block mb-4">
             <div className="text-brand-gold mb-1">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" />
              </svg>
            </div>
            <h2 className="text-xl font-serif tracking-widest text-brand-gold mb-1 leading-none">NAVEEN</h2>
          </Link>
          <p className="text-xs text-gray-400 leading-relaxed font-light">
            Welcome to Naveen, where we pride ourselves on providing exceptional ethnic fashion items that celebrate tradition with modern elegance.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="font-serif text-brand-gold mb-6 text-sm tracking-widest">QUICK LINKS</h4>
          <ul className="space-y-3 text-xs text-gray-400 font-light">
            <li><Link href="/about" className="hover:text-brand-gold">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-brand-gold">Contact Us</Link></li>
            <li><Link href="/products" className="hover:text-brand-gold">Collections</Link></li>
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h4 className="font-serif text-brand-gold mb-6 text-sm tracking-widest">CONTACT US</h4>
          <ul className="space-y-3 text-xs text-gray-400 font-light">
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-brand-gold flex-shrink-0 mt-0.5" />
              <span>Qila Chowk, Adalat Bazaar (Near Qila Mubarak), Patiala, Punjab - 147001</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-brand-gold flex-shrink-0" />
              <a href="tel:+918005719979" className="hover:text-brand-gold">+91 80057 19979</a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-brand-gold flex-shrink-0" />
              <span>10:30 AM – 8:30 PM (All 7 Days)</span>
            </li>
          </ul>
        </div>

        {/* Newsletter / Contact */}
        <div>
          <h4 className="font-serif text-brand-gold mb-6 text-sm tracking-widest">NEWSLETTER</h4>
          <p className="text-xs text-gray-400 font-light mb-4">Subscribe to receive updates, access to exclusive deals, and more.</p>
          <div className="flex w-full border border-brand-gold/30 rounded overflow-hidden">
            <input 
              type="email" 
              placeholder="Email address" 
              className="w-full bg-transparent px-4 py-2 text-xs text-white focus:outline-none placeholder-gray-500"
            />
            <button className="bg-brand-gold text-brand-dark px-4 py-2 text-[10px] font-bold tracking-wider hover:bg-brand-gold-light transition-colors uppercase">
              Subscribe
            </button>
          </div>
        </div>
      </div>
      
      {/* Copyright */}
      <div className="border-t border-brand-gold/20 py-6 text-center text-[10px] text-gray-500 tracking-wider">
        &copy; {new Date().getFullYear()} NAVEEN. ALL RIGHTS RESERVED.
      </div>
    </footer>
  );
}
