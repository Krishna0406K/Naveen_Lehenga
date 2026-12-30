"use client";

import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { Search, User, ShoppingBag, Menu, ChevronDown, X } from "lucide-react";
import { useState, useEffect, useRef } from "react";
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
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);
  const { cartCount } = useCart();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentCategory = searchParams?.get("category");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSearchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      router.push(`/products?search=${encodeURIComponent(query)}`);
    } else {
      router.push("/products");
    }
    setIsSearchOpen(false);
  };

  const handleQuickSearch = (term: string) => {
    setSearchQuery(term);
    router.push(`/products?search=${encodeURIComponent(term)}`);
    setIsSearchOpen(false);
  };

  if (pathname?.startsWith("/admin")) {
    return null;
  }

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
            
            {/* Wedding Dropdown with Groom Sherwani & Bride Lehenga */}
            <li className="relative group">
              <Link 
                href="/wedding" 
                className={`flex items-center gap-1 py-1 ${
                  pathname.startsWith("/wedding") || currentCategory === "groom-sherwani" || currentCategory === "bride-lehenga"
                    ? "text-brand-gold border-b border-brand-gold pb-1"
                    : "hover:text-brand-gold transition-colors"
                }`}
              >
                Wedding
                <ChevronDown className="w-3 h-3 group-hover:rotate-180 transition-transform duration-200" />
              </Link>
              <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-48 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="bg-brand-darker border border-brand-gold/30 shadow-2xl py-2 rounded-sm backdrop-blur-md">
                  <Link 
                    href="/wedding" 
                    className="block px-4 py-2 text-[10px] tracking-wider text-brand-gold hover:bg-brand-gold/10 transition-colors border-b border-brand-gold/10 font-bold"
                  >
                    All Wedding
                  </Link>
                  <Link 
                    href="/wedding/groom-sherwani" 
                    className="block px-4 py-2 text-[10px] tracking-wider text-gray-300 hover:text-brand-gold hover:bg-brand-gold/10 transition-colors"
                  >
                    Groom Sherwani
                  </Link>
                  <Link 
                    href="/wedding/bride-lehenga" 
                    className="block px-4 py-2 text-[10px] tracking-wider text-gray-300 hover:text-brand-gold hover:bg-brand-gold/10 transition-colors"
                  >
                    Bride Lehenga
                  </Link>
                </div>
              </div>
            </li>

            <li><Link href="/products" className={isActive("/products") && !currentCategory ? "text-brand-gold border-b border-brand-gold pb-1" : "hover:text-brand-gold transition-colors"}>Collections</Link></li>
            <li><Link href="/contact" className={getLinkClass("/contact")}>Contact</Link></li>
          </ul>
        </nav>

        {/* Right Icons */}
        <div className="flex items-center gap-4 lg:gap-6">
          <button
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className={`transition-colors p-1 rounded ${
              isSearchOpen ? "text-brand-gold bg-brand-gold/10" : "text-brand-gold-light hover:text-white"
            }`}
            aria-label="Search"
            title="Search products"
          >
            <Search className="w-5 h-5" />
          </button>
          <Link href="/profile" className="text-brand-gold-light hover:text-white transition-colors">
            <User className="w-5 h-5" />
          </Link>
          <Link href="/cart" className="text-brand-gold-light hover:text-white transition-colors relative">
            <ShoppingBag className="w-5 h-5" />
            <span
              suppressHydrationWarning
              className="absolute -top-2 -right-2 bg-brand-gold text-brand-darker w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center"
            >
              {mounted ? cartCount : 0}
            </span>
          </Link>
        </div>
      </div>

      {/* Interactive Search Bar / Overlay */}
      {isSearchOpen && (
        <div className="border-t border-brand-gold/20 bg-brand-dark/95 backdrop-blur-md px-4 py-4 md:px-8 shadow-2xl transition-all">
          <div className="max-w-4xl mx-auto">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <Search className="w-5 h-5 text-brand-gold absolute left-4 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sarees, suits, lehengas, kurtis, fabrics, collections..."
                className="w-full bg-brand-darker/90 border border-brand-gold/40 text-white placeholder-gray-400 pl-12 pr-28 py-3 rounded-lg focus:outline-none focus:border-brand-gold text-sm tracking-wide shadow-inner"
              />
              <div className="absolute right-3 flex items-center gap-2">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="p-1 text-gray-400 hover:text-white transition-colors"
                    title="Clear"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-brand-gold text-brand-dark font-semibold text-xs rounded hover:bg-brand-gold-light transition-colors"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-white rounded hover:bg-white/10 transition-colors"
                  title="Close search"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </form>

            {/* Quick search tags */}
            <div className="flex items-center gap-2 mt-3 text-xs flex-wrap">
              <span className="text-gray-400 text-[11px] uppercase tracking-wider">Popular:</span>
              {["Banarasi Saree", "Bridal Lehenga", "Silk", "Suits", "Kurtis", "Fulkaris", "Dupattas"].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleQuickSearch(tag)}
                  className="px-2.5 py-1 rounded-full border border-brand-gold/30 text-brand-gold-light hover:border-brand-gold hover:text-white hover:bg-brand-gold/10 transition-colors text-[11px]"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className={`${isMenuOpen ? "block" : "hidden"} md:hidden bg-brand-darker border-t border-brand-gold/20`}>
        {/* Mobile Search Input */}
        <div className="p-4 border-b border-brand-gold/20">
          <form
            onSubmit={(e) => {
              setIsMenuOpen(false);
              handleSearchSubmit(e);
            }}
            className="relative flex items-center"
          >
            <Search className="w-4 h-4 text-brand-gold absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sarees, suits, lehengas..."
              className="w-full bg-brand-dark border border-brand-gold/30 text-white placeholder-gray-400 pl-9 pr-16 py-2 rounded text-xs focus:outline-none focus:border-brand-gold"
            />
            <button
              type="submit"
              className="absolute right-1 px-3 py-1 bg-brand-gold text-brand-dark font-semibold text-[11px] rounded"
            >
              Go
            </button>
          </form>
        </div>
        <ul className="flex flex-col py-4 text-xs font-medium tracking-widest text-brand-gold-light uppercase px-4 space-y-4">
          <li><Link href="/" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Home</Link></li>
          <li><Link href="/products?category=sarees" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Sarees</Link></li>
          <li><Link href="/products?category=suits" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Suits</Link></li>
          <li><Link href="/products?category=lehenga" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Lehenga</Link></li>
          <li><Link href="/products?category=kurtis" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Kurtis</Link></li>
          <li><Link href="/products?category=dupattas" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Dupattas</Link></li>
          <li><Link href="/products?category=fulkaris" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Fulkaris</Link></li>
          
          {/* Mobile Wedding section */}
          <div className="border-y border-brand-gold/15 py-3 my-1">
            <Link 
              href="/wedding" 
              onClick={() => setIsMenuOpen(false)} 
              className="block text-brand-gold font-bold tracking-widest text-xs mb-2"
            >
              Wedding Collection
            </Link>
            <div className="pl-3 space-y-2 border-l border-brand-gold/30">
              <Link 
                href="/wedding/groom-sherwani" 
                onClick={() => setIsMenuOpen(false)} 
                className="block text-gray-300 hover:text-brand-gold text-[11px]"
              >
                &bull; Groom Sherwani
              </Link>
              <Link 
                href="/wedding/bride-lehenga" 
                onClick={() => setIsMenuOpen(false)} 
                className="block text-gray-300 hover:text-brand-gold text-[11px]"
              >
                &bull; Bride Lehenga
              </Link>
            </div>
          </div>

          <li><Link href="/products" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Collections</Link></li>
          <li><Link href="/contact" onClick={() => setIsMenuOpen(false)} className="block hover:text-brand-gold">Contact Us</Link></li>
        </ul>
      </nav>
    </header>
  );
}
