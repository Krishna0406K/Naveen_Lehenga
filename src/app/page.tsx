"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { Heart, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";

// Authentic, pre-optimized Cloudinary images for instant zero-latency first render
const defaultCategories = [
  { id: "sarees", name: "SAREES", href: "/products?category=sarees", image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790925782/kons56irc4d6twwt3808.jpg" },
  { id: "suits", name: "SUITS", href: "/products?category=suits", image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933784/jci0hou8w1znvyrrl7zq.jpg" },
  { id: "lehenga", name: "LEHENGA", href: "/products?category=lehenga", image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933718/nay7iddqlay1wtaz1rpr.jpg" },
  { id: "kurtis", name: "KURTIS", href: "/products?category=kurtis", image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933623/zbqbsj1nqjpmpxdw0jug.webp" },
  { id: "dupattas", name: "DUPATTAS", href: "/products?category=dupattas", image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790925782/reuuyqoftd5s297h2gnq.jpg" },
  { id: "fulkaris", name: "FULKARIS", href: "/products?category=fulkaris", image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933783/dpbkjavasooeuc1bjw3g.jpg" },
  { id: "bride-lehenga", name: "BRIDE LEHENGA", href: "/wedding/bride-lehenga", image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933718/wfawa9zrfxoryydp26qd.jpg" },
  { id: "groom-sherwani", name: "GROOM SHERWANI", href: "/wedding/groom-sherwani", image: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=800" },
];

const defaultBestSellers = [
  { id: "kons56irc4d6twwt3808", name: "Royal Zari Silk Saree", category: "Sarees", price: 4999, image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790925782/kons56irc4d6twwt3808.jpg" },
  { id: "wfawa9zrfxoryydp26qd", name: "Imperial Zardozi Bridal Lehenga", category: "Bride Lehenga", price: 24999, image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933718/wfawa9zrfxoryydp26qd.jpg" },
  { id: "zbqbsj1nqjpmpxdw0jug", name: "Handcrafted Festive Kurti Set", category: "Kurtis", price: 3499, image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933623/zbqbsj1nqjpmpxdw0jug.webp" },
  { id: "jci0hou8w1znvyrrl7zq", name: "Chanderi Embroidered Suit Set", category: "Suits", price: 4299, image: "https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_600/v1790933784/jci0hou8w1znvyrrl7zq.jpg" },
];

// In-memory module-level persistent cache across route navigations
let cachedCategoriesData: any[] | null = null;
let cachedBestSellersData: any[] | null = null;
let isHomepageDataFetched = false;

export default function Home() {
  const { addToCart } = useCart();
  // Initialize with cached data if user is returning from another page (0ms render time)
  const [categories, setCategories] = useState<any[]>(() => cachedCategoriesData || defaultCategories);
  const [bestSellers, setBestSellers] = useState<any[]>(() => cachedBestSellersData || defaultBestSellers);

  useEffect(() => {
    let isMounted = true;

    async function loadHomepageData() {
      try {
        const res = await fetch("/api/media/homepage", {
          cache: "no-store"
        });
        if (!res.ok) return;
        const data = await res.json();

        if (isMounted && data.categories && data.categories.length > 0) {
          cachedCategoriesData = data.categories;
          cachedBestSellersData = data.bestSellers;
          setCategories(data.categories);
          setBestSellers(data.bestSellers);
        }
      } catch (err) {
        console.warn("Background homepage refresh non-critical:", err);
      }
    }

    loadHomepageData();

    const handleSync = () => {
      loadHomepageData();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('naveen_products_updated', handleSync);
      window.addEventListener('storage', handleSync);
    }

    return () => {
      isMounted = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('naveen_products_updated', handleSync);
        window.removeEventListener('storage', handleSync);
      }
    };
  }, []);

  return (
    <div className="w-full bg-brand-dark">
      {/* Hero Section */}
      <section className="relative w-full overflow-hidden border-b border-brand-gold/20 pt-10 pb-20">
        <div className="container mx-auto px-4 md:px-8 relative z-20 flex flex-col md:flex-row items-center justify-between min-h-[60vh] gap-10">
          
          {/* Left Text */}
          <div className="w-full md:w-1/3 text-center md:text-left">
            <p className="text-brand-gold-light text-[10px] uppercase tracking-[0.2em] mb-4">Timeless Indian Ethnic Wear</p>
            <h2 className="text-4xl md:text-6xl font-serif text-white leading-tight mb-6">
              Grace in<br /><span className="italic text-brand-gold">Every Drape</span>
            </h2>
            <p className="text-sm text-gray-300 mb-8 font-light leading-relaxed max-w-sm mx-auto md:mx-0">
              Discover exquisite sarees, suits, lehengas and more — crafted for your most special moments.
            </p>
            <Link 
              href="/products" 
              className="inline-block border border-brand-gold text-brand-gold px-8 py-3 text-xs uppercase tracking-widest hover:bg-brand-gold hover:text-brand-dark transition-colors"
            >
              Explore Collection &rarr;
            </Link>
          </div>

          {/* Center Image */}
          <div className="w-full md:w-1/3 flex justify-center relative">
            {/* Arch Frame */}
            <div className="relative w-full max-w-[350px] aspect-[2/3] border-t-[8px] border-l-[8px] border-r-[8px] border-brand-gold rounded-t-full overflow-hidden">
               <Image 
                  src="/hero.jpg"
                  alt="Hero Model" 
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  priority
               />
            </div>
          </div>

          {/* Right Text */}
          <div className="w-full md:w-1/3 text-center md:text-right flex flex-col items-center md:items-end">
            <div className="border border-brand-gold/30 p-10 rounded-t-full border-b-0 w-full max-w-[250px] flex flex-col items-center">
               <div className="text-brand-gold mb-4">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" />
                </svg>
              </div>
              <h3 className="text-2xl font-serif text-white tracking-widest mb-6">
                TRADITION<br/>MEETS<br/>MODERNITY
              </h3>
              <Link 
                href="/products" 
                className="inline-block border border-brand-gold text-brand-gold px-6 py-2 text-[10px] uppercase tracking-widest hover:bg-brand-gold hover:text-brand-dark transition-colors"
              >
                Shop Now &rarr;
              </Link>
            </div>
          </div>

        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 border-b border-brand-gold/20 relative">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex items-center justify-center gap-4 mb-10">
            <div className="h-[1px] w-12 bg-brand-gold/50"></div>
            <h2 className="text-sm font-medium tracking-[0.2em] text-brand-gold uppercase">Shop By Category</h2>
            <div className="h-[1px] w-12 bg-brand-gold/50"></div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {categories.map((cat: any, idx: number) => (
              <Link href={cat.href || `/products?category=${cat.id}`} key={cat.id} className="group block relative aspect-[3/4] overflow-hidden border border-brand-gold/20 bg-brand-light/30">
                <Image 
                  src={cat.image} 
                  alt={cat.name} 
                  fill 
                  priority={idx < 4}
                  loading={idx < 4 ? "eager" : "lazy"}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-700" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-transparent to-transparent opacity-80" />
                <div className="absolute bottom-6 left-0 right-0 text-center z-10">
                  <div className="text-brand-gold mb-2 flex justify-center">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" /></svg>
                  </div>
                  <h3 className="text-white font-serif tracking-widest text-lg mb-1">{cat.name}</h3>
                  <span className="text-[10px] text-brand-gold-light uppercase tracking-widest group-hover:underline">Shop Now &rarr;</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Royal Wedding Edit Feature Banner */}
      <section className="py-14 bg-gradient-to-b from-brand-dark to-brand-light/30 border-b border-brand-gold/20 relative">
        <div className="container mx-auto px-4 md:px-8">
          <div className="border border-brand-gold/30 bg-black/40 p-6 sm:p-10 text-center relative overflow-hidden">
            <div className="inline-block border border-brand-gold/50 text-brand-gold text-[10px] uppercase tracking-[0.25em] px-3.5 py-1 mb-3">
              Royal Wedding Edit 2026
            </div>
            <h2 className="text-2xl sm:text-4xl font-serif text-white mb-3">
              The Royal Wedding Couture
            </h2>
            <p className="text-gray-300 text-xs sm:text-sm font-light max-w-xl mx-auto mb-6">
              Grand bridal lehengas handcrafted in pure zardozi silk, paired with regal raw-silk groom sherwanis. Designed for kings and queens.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link 
                href="/wedding/bride-lehenga"
                className="bg-brand-gold text-brand-dark font-semibold px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-white transition-colors"
              >
                👰 Bride Lehenga Collection
              </Link>
              <Link 
                href="/wedding/groom-sherwani"
                className="border border-brand-gold text-brand-gold px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-brand-gold hover:text-brand-dark transition-colors"
              >
                👑 Groom Sherwani Collection
              </Link>
              <Link 
                href="/wedding"
                className="text-xs uppercase tracking-widest text-brand-gold-light underline underline-offset-4 hover:text-white transition-colors px-2 py-2.5"
              >
                View All Wedding &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Best Sellers Section */}
      <section className="py-16 border-b border-brand-gold/20">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex items-center justify-center gap-4 mb-10">
            <div className="h-[1px] w-12 bg-brand-gold/50"></div>
            <h2 className="text-sm font-medium tracking-[0.2em] text-brand-gold uppercase">Best Sellers</h2>
            <div className="h-[1px] w-12 bg-brand-gold/50"></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {bestSellers.map((product: any) => (
              <div key={product.id} className="group border border-brand-gold/20 bg-brand-light flex flex-col relative">
                <Link href={`/product/${encodeURIComponent(product.id)}${product.category ? `?category=${encodeURIComponent(product.category)}` : ''}`} className="block relative aspect-[3/4] overflow-hidden bg-brand-light/30">
                  <Image 
                    src={product.image} 
                    alt={product.name} 
                    fill 
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-700" 
                  />
                </Link>
                <button className="absolute top-3 left-3 text-brand-gold hover:text-white z-10">
                  <Heart className="w-5 h-5" />
                </button>
                <div className="p-4 flex flex-col flex-grow">
                  <Link href={`/product/${encodeURIComponent(product.id)}${product.category ? `?category=${encodeURIComponent(product.category)}` : ''}`} className="hover:text-brand-gold transition-colors">
                    <h3 className="text-sm text-gray-200 font-medium line-clamp-1 mb-2 capitalize">{product.name}</h3>
                  </Link>
                  <div className="text-brand-gold font-bold mb-4">₹ {product.price.toLocaleString("en-IN")}</div>
                  <button 
                    onClick={() => addToCart({ id: product.id, name: product.name, price: product.price, image: product.image })}
                    className="w-full mt-auto border border-brand-gold/50 text-brand-gold-light py-2 text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-brand-gold hover:text-brand-dark transition-colors"
                  >
                    Add To Cart <ShoppingCart className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center mt-12">
            <Link href="/products" className="text-xs uppercase tracking-[0.2em] text-brand-gold flex items-center gap-2 hover:text-white transition-colors">
              <span className="h-[1px] w-8 bg-brand-gold/50 block"></span>
              View All Collections &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* Exclusive Collection Banner */}
      <section className="py-16 bg-brand-dark relative overflow-hidden">
        <div className="container mx-auto px-4 md:px-8 relative z-10 flex flex-col lg:flex-row items-center gap-12 border border-brand-gold/30 bg-brand-light/50 p-6 md:p-12">
          
          <div className="w-full lg:w-1/3 relative aspect-square md:aspect-[3/4] overflow-hidden border border-brand-gold/30">
            <Image src="/down_main.jpg" alt="Exclusive Collection" fill className="object-cover" />
          </div>

          <div className="w-full lg:w-1/3 text-center lg:text-left">
            <p className="text-[10px] text-brand-gold uppercase tracking-[0.2em] mb-4">Exclusive Collection</p>
            <h2 className="text-3xl md:text-5xl font-serif text-white mb-6 leading-tight">
              Crafted for Every<br/><span className="italic text-brand-gold">Occasion</span>
            </h2>
            <p className="text-sm text-gray-300 font-light mb-8 max-w-sm mx-auto lg:mx-0">
              From festive celebrations to intimate gatherings, find the perfect outfit that tells your story.
            </p>
            <Link 
              href="/products" 
              className="inline-block border border-brand-gold text-brand-gold px-8 py-3 text-xs uppercase tracking-widest hover:bg-brand-gold hover:text-brand-dark transition-colors"
            >
              Discover More &rarr;
            </Link>
          </div>

          <div className="w-full lg:w-1/3 border border-brand-gold/30 p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="text-brand-gold"><Heart className="w-6 h-6" /></div>
              <div>
                <h4 className="text-sm font-bold text-white mb-1 uppercase tracking-wider">100% Real Pure Silk</h4>
                <p className="text-xs text-gray-400">Tested real silk with pure gold/silver threads</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="text-brand-gold"><ShoppingCart className="w-6 h-6" /></div>
              <div>
                <h4 className="text-sm font-bold text-white mb-1 uppercase tracking-wider">70+ Years Trusted</h4>
                <p className="text-xs text-gray-400">Since 1950 in Patiala</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="text-brand-gold">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              </div>
              <div>
                <h4 className="text-sm font-bold text-white mb-1 uppercase tracking-wider">Safe Doorstep Delivery</h4>
                <p className="text-xs text-gray-400">Pan India. Free above ₹9,999.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="text-brand-gold">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
              </div>
              <div>
                <h4 className="text-sm font-bold text-white mb-1 uppercase tracking-wider">Direct Shop Contact</h4>
                <p className="text-xs text-gray-400">Call or WhatsApp anytime</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* New Sections based on Naveen Lehengaa features */}
      <ReviewsSection />
      <VisitShopSection />
    </div>
  );
}




function ReviewsSection() {
  const reviews = [
    { text: "I ordered my wedding lehenga to Canada. The pure silk fabric and heavy gold embroidery were so beautiful. It arrived safely in 4 days!", author: "Priya S." },
    { text: "The Banarasi silk saree was 100% pure silk with genuine golden zari work. Excellent quality and very easy ordering process.", author: "Aman K." },
    { text: "Naveen Lehngas is the best shop in Patiala. We visited their Qila Chowk store and bought suits and sarees for the whole wedding. Very honest prices.", author: "Gurpreet M." },
    { text: "Absolutely loved the Fulkari dupatta! The colors are vibrant and the handwork is so authentic.", author: "Simran J." },
    { text: "Customer service is top-notch. They helped me pick the right size for my Sherwani over WhatsApp.", author: "Rahul D." }
  ];
  
  const reviewsScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      if (reviewsScrollRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = reviewsScrollRef.current;
        if (scrollLeft + clientWidth >= scrollWidth - 10) {
          reviewsScrollRef.current.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          reviewsScrollRef.current.scrollBy({ left: 350, behavior: "smooth" });
        }
      }
    }, 4000); // 4 seconds per review

    return () => clearInterval(interval);
  }, []);

  return (
    <section className="py-16 border-t border-brand-gold/20 relative bg-brand-dark">
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex flex-col items-center justify-center mb-10">
          <div className="flex items-center gap-4 mb-4">
            <div className="h-[1px] w-12 bg-brand-gold/50"></div>
            <h2 className="text-sm font-medium tracking-[0.2em] text-brand-gold uppercase">Happy Customers</h2>
            <div className="h-[1px] w-12 bg-brand-gold/50"></div>
          </div>
          <h3 className="text-2xl md:text-3xl font-serif text-white tracking-widest text-center">WHAT BRIDES SAY</h3>
        </div>
        
        <div ref={reviewsScrollRef} className="flex overflow-x-auto gap-6 pb-6 snap-x snap-mandatory no-scrollbar">
          {reviews.map((review, i) => (
            <div key={i} className="w-72 md:w-96 shrink-0 snap-center border border-brand-gold/30 bg-brand-light/30 p-8 flex flex-col items-center text-center">
              <div className="flex text-brand-gold mb-4">
                {[...Array(5)].map((_, j) => <Heart key={j} className="w-4 h-4 fill-current mx-1" />)}
              </div>
              <p className="text-sm text-gray-300 font-light italic mb-6">"{review.text}"</p>
              <h4 className="text-brand-gold font-serif uppercase tracking-wider">{review.author}</h4>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}



function VisitShopSection() {
  return (
    <section className="py-16 border-t border-brand-gold/20 relative bg-brand-dark">
      <div className="container mx-auto px-4 md:px-8 flex flex-col md:flex-row gap-12 items-center">
        <div className="w-full md:w-1/2">
          <h2 className="text-brand-gold text-sm font-bold tracking-widest uppercase mb-4">Naveen Lehngas - Patiala Shop (Est. 1950)</h2>
          <h3 className="text-3xl font-serif text-white mb-6">Visit Our Showroom</h3>
          <p className="text-gray-300 font-light mb-6 text-sm leading-relaxed">
            Punjab's trusted family dress shop since 1950. Thousands of families have trusted us with their wedding shopping. Every single saree and lehenga is made with tested real silk and pure gold or silver threads that last for years.
          </p>
          <div className="space-y-4 mb-8">
            <div className="flex items-start gap-4">
              <div className="text-brand-gold mt-1">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 21s-8-4.5-8-11a8 8 0 1 1 16 0c0 6.5-8 11-8 11z"/><circle cx="12" cy="10" r="3"/></svg>
              </div>
              <div>
                <p className="text-white font-medium">Qila Chowk, Adalat Bazaar</p>
                <p className="text-gray-400 text-xs">(Near Qila Mubarak), Patiala, Punjab - 147001</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="text-brand-gold mt-1">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <div>
                <p className="text-white font-medium">Open All 7 Days a Week</p>
                <p className="text-gray-400 text-xs">10:30 AM – 8:30 PM</p>
              </div>
            </div>
          </div>
          <a href="https://www.google.com/maps/place/Naveen+Lehngas+Suits+%26+Sarees" target="_blank" rel="noreferrer" className="inline-block bg-brand-gold text-brand-dark font-bold text-xs uppercase tracking-widest px-8 py-3 hover:bg-white transition-colors">
            Open Google Maps
          </a>
        </div>
        <div className="w-full md:w-1/2 aspect-video bg-gray-800 border border-brand-gold/30 relative">
          <iframe 
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3443.0807758369443!2d76.40171531109968!3d30.324816274643033!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x391028f9557d4023%3A0x20ce707e17061ac6!2sNaveen%20Lehngas%20Suits%20%26%20Sarees!5e0!3m2!1sen!2sin!4v1715077464161!5m2!1sen!2sin" 
            width="100%" 
            height="100%" 
            style={{border: 0}} 
            allowFullScreen={false} 
            loading="lazy" 
            referrerPolicy="no-referrer-when-downgrade"
            title="Naveen Lehngas Location"
            className="absolute inset-0"
          ></iframe>
        </div>
      </div>
    </section>
  );
}
