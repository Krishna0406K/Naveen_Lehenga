"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Search, User, ShoppingBag, Menu } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/context/CartContext";

const FacebookIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"></path></svg>
);
const InstagramIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
);
const TwitterIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path></svg>
);
const YoutubeIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 00-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 00-1.94 2A29 29 0 001 11.75a29 29 0 00.46 5.33A2.78 2.78 0 003.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 001.94-2 29 29 0 00.46-5.25 29 29 0 00-.46-5.33z"></path><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon></svg>
);

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { cartCount } = useCart();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentCategory = searchParams?.get("category");

  const isActive = (path: string, categoryQuery?: string) => {
    if (categoryQuery) {
      return pathname === path && currentCategory === categoryQuery;
    }
    // If it's the home page, ensure there are no category params
    if (path === "/") {
      return pathname === "/" && !currentCategory;
    }
    return pathname === path && !currentCategory;
  };

  const getLinkClass = (path: string, categoryQuery?: string) => {
    const active = isActive(path, categoryQuery);
    return active
      ? "text-brand-gold border-b border-brand-gold pb-1"
      : "hover:text-brand-gold transition-colors";
  };

  return (
    <header className="w-full bg-brand-darker border-b border-brand-gold/20 sticky top-0 z-40">
      {/* Top Bar */}
      <div className="bg-brand-dark text-brand-gold-light text-[10px] uppercase tracking-widest py-2 px-4 md:px-8 flex justify-between items-center border-b border-brand-gold/20">
        <div className="flex items-center gap-2">
           <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 21s-8-4.5-8-11a8 8 0 1 1 16 0c0 6.5-8 11-8 11z"/><circle cx="12" cy="10" r="3"/></svg>
           <span className="hidden sm:inline">Qila Chowk, Patiala</span>
           <span className="sm:hidden">Patiala</span>
        </div>
        <div className="hidden md:flex gap-4">
          <p>Pan India Delivery at ₹99 · Free Shipping above ₹9,999 <span className="mx-2">·</span> 100% Pure Silk</p>
        </div>
        <div className="flex gap-4 items-center">
          <a href="tel:+918005719979" className="hover:text-white flex items-center gap-1">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
            <span className="hidden sm:inline">+91 80057 19979</span>
          </a>
          <Link href="https://www.facebook.com/naveenlehngas.pta/" target="_blank" className="hover:text-white"><FacebookIcon /></Link>
          <Link href="https://www.instagram.com/naveenlehngas/" target="_blank" className="hover:text-white"><InstagramIcon /></Link>
        </div>
      </div>

      {/* Main Header */}
      <div className="container mx-auto px-4 md:px-8 py-4 flex items-center justify-between">
        
        {/* Mobile Menu & Logo */}
        <div className="flex items-center gap-4">
          <button 
            className="md:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            <Menu className="w-6 h-6 text-brand-gold" />
          </button>
          
          <Link href="/" className="flex flex-col items-center">
            <div className="text-brand-gold mb-1">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" />
              </svg>
            </div>
            <h1 className="text-xl font-serif text-brand-gold tracking-widest text-center leading-none">NAVEEN</h1>
            <p className="text-[6px] tracking-[0.2em] text-brand-gold-light uppercase text-center mt-1">Lehenga, Suit and Sarees</p>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center justify-center flex-1 mx-8">
          <ul className="flex items-center gap-6 lg:gap-8 text-xs font-medium tracking-widest text-brand-gold-light uppercase">
            <li><Link href="/" className={getLinkClass("/")}>Home</Link></li>
            <li><Link href="/products?category=sarees" className={getLinkClass("/products", "sarees")}>Sarees</Link></li>
            <li><Link href="/products?category=suits" className={getLinkClass("/products", "suits")}>Suits</Link></li>
            <li><Link href="/products?category=lehenga" className={getLinkClass("/products", "lehenga")}>Lehenga</Link></li>
            <li><Link href="/products?category=kurtis" className={getLinkClass("/products", "kurtis")}>Kurtis</Link></li>
            <li><Link href="/products?category=dupattas" className={getLinkClass("/products", "dupattas")}>Dupattas</Link></li>
            <li><Link href="/products?category=fulkaris" className={getLinkClass("/products", "fulkaris")}>Fulkaris</Link></li>
            <li><Link href="/products?category=sherwani" className={getLinkClass("/products", "sherwani")}>Sherwani</Link></li>
            <li><Link href="/products" className={isActive("/products") && !currentCategory ? "text-brand-gold border-b border-brand-gold pb-1" : "hover:text-brand-gold transition-colors"}>Collections</Link></li>
            <li><Link href="/contact" className={getLinkClass("/contact")}>Contact</Link></li>
          </ul>
        </nav>

        {/* Right Icons */}
        <div className="flex items-center gap-4 lg:gap-6">
          <button className="text-brand-gold-light hover:text-white transition-colors">
            <Search className="w-5 h-5" />
          </button>
          <Link href="/profile" className="text-brand-gold-light hover:text-white transition-colors">
            <User className="w-5 h-5" />
          </Link>
          <Link href="/cart" className="text-brand-gold-light hover:text-white transition-colors relative">
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-2 -right-2 bg-brand-gold text-brand-darker w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center">{cartCount}</span>
          </Link>
        </div>
      </div>

      <nav className={`${isMenuOpen ? "block" : "hidden"} md:hidden bg-brand-darker border-t border-brand-gold/20`}>
        <ul className="flex flex-col py-4 text-xs font-medium tracking-widest text-brand-gold-light uppercase px-4 space-y-4">
          <li><Link href="/" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Home</Link></li>
          <li><Link href="/products?category=sarees" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Sarees</Link></li>
          <li><Link href="/products?category=suits" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Suits</Link></li>
          <li><Link href="/products?category=lehenga" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Lehenga</Link></li>
          <li><Link href="/products?category=kurtis" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Kurtis</Link></li>
          <li><Link href="/products?category=dupattas" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Dupattas</Link></li>
          <li><Link href="/products?category=fulkaris" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Fulkaris</Link></li>
          <li><Link href="/products?category=sherwani" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Sherwani</Link></li>
          <li><Link href="/products" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Collections</Link></li>
          <li><Link href="/contact" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Contact Us</Link></li>
        </ul>
      </nav>
    </header>
  );
}
