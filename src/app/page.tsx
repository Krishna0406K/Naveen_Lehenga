"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { Heart, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/CartContext";

const defaultCategories = [
  { id: "sarees", name: "SAREES", image: "https://images.unsplash.com/photo-1610030469983-98e550d615ef?auto=format&fit=crop&q=80&w=400&h=600" },
  { id: "suits", name: "SUITS", image: "https://images.unsplash.com/photo-1583391733958-6751046747b0?auto=format&fit=crop&q=80&w=400&h=600" },
  { id: "lehenga", name: "LEHENGA", image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=400&h=600" },
  { id: "kurtis", name: "KURTIS", image: "https://images.unsplash.com/photo-1629881640539-7df9452b419b?auto=format&fit=crop&q=80&w=400&h=600" },
  { id: "dupattas", name: "DUPATTAS", image: "https://images.unsplash.com/photo-1601058694080-60b6d2105191?auto=format&fit=crop&q=80&w=400&h=600" },
  { id: "fulkaris", name: "FULKARIS", image: "https://images.unsplash.com/photo-1603417772186-30be28eb0008?auto=format&fit=crop&q=80&w=400&h=600" },
  { id: "sherwani", name: "SHERWANI", image: "https://images.unsplash.com/photo-1582298716388-c7117e335759?auto=format&fit=crop&q=80&w=400&h=600" },
];

const defaultBestSellers = [
  { id: "1", name: "Royal Georgette Saree", price: 4999, image: "https://images.unsplash.com/photo-1610030469983-98e550d615ef?auto=format&fit=crop&q=80&w=400&h=600" },
  { id: "2", name: "Embroidered Kurti Set", price: 3499, image: "https://images.unsplash.com/photo-1583391733958-6751046747b0?auto=format&fit=crop&q=80&w=400&h=600" },
  { id: "3", name: "Designer Lehenga Set", price: 12999, image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=400&h=600" },
  { id: "4", name: "Chikankari Suit Set", price: 2999, image: "https://images.unsplash.com/photo-1629881640539-7df9452b419b?auto=format&fit=crop&q=80&w=400&h=600" },
];

export default function Home() {
  const { addToCart } = useCart();
  const [categories, setCategories] = useState(defaultCategories);
  const [bestSellers, setBestSellers] = useState(defaultBestSellers);

  useEffect(() => {
    async function fetchHomepageData() {
      try {
        const [sareesRes, suitsRes, lehengaRes, kurtisRes, dupattasRes, fulkarisRes, sherwaniRes] = await Promise.all([
          fetch("/api/media/sarees", { cache: "no-store" }).then(r => r.json()),
          fetch("/api/media/suits", { cache: "no-store" }).then(r => r.json()),
          fetch("/api/media/lehenga", { cache: "no-store" }).then(r => r.json()),
          fetch("/api/media/kurtis", { cache: "no-store" }).then(r => r.json()),
          fetch("/api/media/dupattas", { cache: "no-store" }).then(r => r.json()),
          fetch("/api/media/fulkaris", { cache: "no-store" }).then(r => r.json()),
          fetch("/api/media/sherwani", { cache: "no-store" }).then(r => r.json())
        ]);
        
        const getFirstImage = (res: any, fallback: string) => 
          res.media && res.media.length > 0 ? res.media[0].secure_url.replace("/upload/", "/upload/w_400,f_auto,q_auto/") : fallback;

        setCategories([
          { id: "sarees", name: "SAREES", image: getFirstImage(sareesRes, defaultCategories[0].image) },
          { id: "suits", name: "SUITS", image: getFirstImage(suitsRes, defaultCategories[1].image) },
          { id: "lehenga", name: "LEHENGA", image: getFirstImage(lehengaRes, defaultCategories[2].image) },
          { id: "kurtis", name: "KURTIS", image: getFirstImage(kurtisRes, defaultCategories[3].image) },
          { id: "dupattas", name: "DUPATTAS", image: getFirstImage(dupattasRes, defaultCategories[4].image) },
          { id: "fulkaris", name: "FULKARIS", image: getFirstImage(fulkarisRes, defaultCategories[5].image) },
          { id: "sherwani", name: "SHERWANI", image: getFirstImage(sherwaniRes, defaultCategories[6].image) },
        ]);

        const allMedia = [
          ...(sareesRes.media || []),
          ...(lehengaRes.media || []),
          ...(kurtisRes.media || []),
          ...(suitsRes.media || []),
          ...(dupattasRes.media || []),
          ...(fulkarisRes.media || []),
          ...(sherwaniRes.media || [])
        ];

        if (allMedia.length > 0) {
          // Shuffle or take first from each
          const picked = [
            sareesRes.media?.[0], 
            lehengaRes.media?.[0], 
            kurtisRes.media?.[0], 
            suitsRes.media?.[0],
            dupattasRes.media?.[0],
            fulkarisRes.media?.[0],
            sherwaniRes.media?.[0]
          ].filter(Boolean);

          // If we don't have 4 distinct categories, just fill with whatever we have
          while(picked.length < 4 && allMedia.length > picked.length) {
            const nextItem = allMedia.find(m => !picked.includes(m));
            if(nextItem) picked.push(nextItem);
            else break;
          }

          setBestSellers(picked.map((m: any) => ({
            id: m.public_id,
            name: m.public_id.split('/').pop().replace(/-/g, ' ').replace(/_/g, ' '),
            price: 3499 + (Math.floor(Math.random() * 3) * 1000), // Random realistic price
            image: m.secure_url.replace("/upload/", "/upload/w_400,f_auto,q_auto/")
          })));
        }

      } catch (err) {
        console.error("Error fetching homepage images:", err);
      }
    }
    fetchHomepageData();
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
            {categories.map((cat) => (
              <Link href={`/products?category=${cat.id}`} key={cat.id} className="group block relative aspect-[3/4] overflow-hidden border border-brand-gold/20">
                <Image src={cat.image} alt={cat.name} fill className="object-cover group-hover:scale-105 transition-transform duration-700" sizes="(max-width: 768px) 50vw, 25vw" />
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

      {/* Best Sellers Section */}
      <section className="py-16 border-b border-brand-gold/20">
        <div className="container mx-auto px-4 md:px-8">
          <div className="flex items-center justify-center gap-4 mb-10">
            <div className="h-[1px] w-12 bg-brand-gold/50"></div>
            <h2 className="text-sm font-medium tracking-[0.2em] text-brand-gold uppercase">Best Sellers</h2>
            <div className="h-[1px] w-12 bg-brand-gold/50"></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {bestSellers.map((product) => (
              <div key={product.id} className="group border border-brand-gold/20 bg-brand-light flex flex-col relative">
                <Link href={`/product/${encodeURIComponent(product.id)}`} className="block relative aspect-[3/4] overflow-hidden">
                  <Image src={product.image} alt={product.name} fill className="object-cover group-hover:scale-105 transition-transform duration-700" sizes="(max-width: 768px) 100vw, 25vw" />
                </Link>
                <button className="absolute top-3 left-3 text-brand-gold hover:text-white z-10">
                  <Heart className="w-5 h-5" />
                </button>
                <div className="p-4 flex flex-col flex-grow">
                  <Link href={`/product/${encodeURIComponent(product.id)}`} className="hover:text-brand-gold transition-colors">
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
