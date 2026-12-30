"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useRef, useMemo, Suspense } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { 
  Star, 
  Heart, 
  ShoppingCart, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  Check, 
  ArrowUpDown, 
  SlidersHorizontal, 
  RotateCcw,
  Sparkles,
  ArrowRight,
  Crown
} from "lucide-react";
import { useCart } from "@/context/CartContext";

function ProductCard({ product }: { product: any }) {
  const { addToCart } = useCart();
  const [isLoaded, setIsLoaded] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);

  const handleAddToCart = () => {
    addToCart({ 
      id: product.id, 
      name: product.name, 
      price: product.price, 
      image: product.image 
    });
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1600);
  };

  const productUrl = `/product/${encodeURIComponent(product.id)}?category=${encodeURIComponent(product.subCategory || product.wedding_type || 'Wedding')}`;

  return (
    <div className="group border border-brand-gold/20 bg-brand-light flex flex-col relative transition-all duration-300 hover:border-brand-gold/60 hover:shadow-lg hover:shadow-brand-gold/5">
      <Link 
        href={productUrl} 
        className="block relative aspect-[3/4] overflow-hidden bg-brand-dark/40"
      >
        {!isLoaded && (
          <div className="absolute inset-0 bg-brand-light/60 animate-pulse flex items-center justify-center z-0">
            <div className="w-6 h-6 border-2 border-brand-gold/30 border-t-brand-gold rounded-full animate-spin" />
          </div>
        )}

        <Image 
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          loading="lazy"
          onLoad={() => setIsLoaded(true)}
          className={`object-cover group-hover:scale-105 transition-all duration-700 ${
            isLoaded ? "opacity-100 scale-100" : "opacity-0 scale-95"
          }`}
        />

        <div className="absolute top-2 left-2 z-10">
          <span className="bg-brand-dark/90 text-brand-gold text-[10px] tracking-widest uppercase px-2 py-0.5 border border-brand-gold/30 font-medium">
            {product.subCategory || "Wedding Couture"}
          </span>
        </div>

        <button 
          onClick={(e) => {
            e.preventDefault();
            setIsWishlisted(!isWishlisted);
          }}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-md transition-all duration-200 z-10 ${
            isWishlisted 
              ? "bg-rose-950/80 text-rose-400 border border-rose-500/40" 
              : "bg-brand-dark/60 text-white/70 hover:text-white hover:bg-brand-dark/90"
          }`}
        >
          <Heart size={14} className={isWishlisted ? "fill-current" : ""} />
        </button>

        {product.isSoldOut && (
          <div className="absolute inset-0 bg-brand-dark/75 backdrop-blur-[2px] flex items-center justify-center z-10">
            <span className="text-white text-xs tracking-widest uppercase border border-white/30 px-3 py-1 font-serif bg-black/40">
              Reserved
            </span>
          </div>
        )}
      </Link>

      <div className="p-3.5 flex flex-col flex-1 bg-brand-light">
        <div className="flex items-center gap-1 mb-1">
          <div className="flex text-amber-400">
            {[...Array(5)].map((_, i) => (
              <Star 
                key={i} 
                size={11} 
                className={i < Math.floor(product.rating || 5) ? "fill-amber-400 text-amber-400" : "text-brand-dark/20"} 
              />
            ))}
          </div>
          <span className="text-[10px] text-brand-muted font-sans ml-0.5">
            ({product.reviews || 28})
          </span>
        </div>

        <Link 
          href={productUrl}
          className="font-serif text-sm font-medium text-brand-dark group-hover:text-brand-gold transition-colors line-clamp-1 mb-1.5"
          title={product.name}
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-2 flex items-center justify-between border-t border-brand-gold/10">
          <div>
            <span className="font-serif text-base font-semibold text-brand-dark">
              ₹{Number(product.price).toLocaleString('en-IN')}
            </span>
            {product.originalPrice && (
              <span className="text-xs text-brand-muted line-through ml-1.5 font-sans">
                ₹{Number(product.originalPrice).toLocaleString('en-IN')}
              </span>
            )}
          </div>

          <button
            onClick={handleAddToCart}
            disabled={product.isSoldOut || isAdded}
            className={`p-2 transition-all duration-200 ${
              isAdded 
                ? "bg-emerald-700 text-white" 
                : product.isSoldOut
                ? "opacity-40 cursor-not-allowed bg-brand-dark/10 text-brand-dark/40"
                : "bg-brand-dark text-brand-gold hover:bg-brand-gold hover:text-brand-dark"
            }`}
            title="Add to cart"
            aria-label="Add to cart"
          >
            {isAdded ? <Check size={14} /> : <ShoppingCart size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
}

function WeddingContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | "bride-lehenga" | "groom-sherwani">("all");

  const [priceRange, setPriceRange] = useState<[number, number]>([0, 150000]);
  const [sortBy, setSortBy] = useState("featured");
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  // Pagination state
  const ITEMS_PER_PAGE = 12;
  const pageParam = parseInt(searchParams.get("page") || "1", 10);
  const [currentPage, setCurrentPage] = useState(Number.isNaN(pageParam) || pageParam < 1 ? 1 : pageParam);
  const gridTopRef = useRef<HTMLDivElement>(null);

  // Synchronize state with URL search param
  useEffect(() => {
    const p = parseInt(searchParams.get("page") || "1", 10);
    const valid = Number.isNaN(p) || p < 1 ? 1 : p;
    if (valid !== currentPage) {
      setCurrentPage(valid);
    }
  }, [searchParams]);

  const updatePage = (newPage: number) => {
    setCurrentPage(newPage);
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
    
    if (gridTopRef.current) {
      const topOffset = gridTopRef.current.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top: Math.max(0, topOffset), behavior: "smooth" });
    }
  };

  useEffect(() => {
    async function loadWeddingProducts() {
      setLoading(true);
      try {
        // Fetch both bride lehengas and groom sherwanis
        const [groomRes, brideRes] = await Promise.all([
          fetch("/api/media/groom-sherwani"),
          fetch("/api/media/bride-lehenga")
        ]);

        const groomData = groomRes.ok ? await groomRes.json() : { media: [] };
        const brideData = brideRes.ok ? await brideRes.json() : { media: [] };

        const rawGroom = groomData.media || groomData.products || [];
        const rawBride = brideData.media || brideData.products || [];

        const taggedGroom = rawGroom.map((m: any, idx: number) => ({
          id: m.public_id || `groom-${idx}`,
          name: m.name || ("Groom " + (m.public_id ? m.public_id.split('/').pop().replace(/-/g, ' ').replace(/_/g, ' ') : `Sherwani ${idx + 1}`)),
          price: m.price || (19999 + (idx * 2000)),
          originalPrice: m.mrp || (29999 + (idx * 2500)),
          image: m.secure_url ? (m.secure_url.startsWith('http') ? m.secure_url.replace('/upload/', '/upload/f_auto,q_auto,w_500/') : m.secure_url) : (m.image || '/hero.jpg'),
          rating: m.rating || 5,
          reviews: 28 + (idx * 3),
          subCategory: "Groom Sherwani",
          weddingType: "groom-sherwani"
        }));

        const taggedBride = rawBride.map((m: any, idx: number) => ({
          id: m.public_id || `bride-${idx}`,
          name: m.name || ("Bridal " + (m.public_id ? m.public_id.split('/').pop().replace(/-/g, ' ').replace(/_/g, ' ') : `Lehenga ${idx + 1}`)),
          price: m.price || (29999 + (idx * 3000)),
          originalPrice: m.mrp || (44999 + (idx * 3500)),
          image: m.secure_url ? (m.secure_url.startsWith('http') ? m.secure_url.replace('/upload/', '/upload/f_auto,q_auto,w_500/') : m.secure_url) : (m.image || '/hero.jpg'),
          rating: m.rating || 5,
          reviews: 35 + (idx * 4),
          subCategory: "Bride Lehenga",
          weddingType: "bride-lehenga"
        }));

        // Interleave for a balanced showcase
        const combined: any[] = [];
        const maxLen = Math.max(taggedBride.length, taggedGroom.length);
        for (let i = 0; i < maxLen; i++) {
          if (i < taggedBride.length) combined.push(taggedBride[i]);
          if (i < taggedGroom.length) combined.push(taggedGroom[i]);
        }

        setProducts(combined);
      } catch (err) {
        console.error("Failed to load wedding products:", err);
      } finally {
        setLoading(false);
      }
    }

    loadWeddingProducts();
  }, []);

  // Filtered & Sorted products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeTab !== "all" && p.weddingType !== activeTab) return false;
      if (p.price < priceRange[0] || p.price > priceRange[1]) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === "price-low") return a.price - b.price;
      if (sortBy === "price-high") return b.price - a.price;
      if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
      return 0;
    });
  }, [products, activeTab, priceRange, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const effectiveCurrentPage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    const start = (effectiveCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, effectiveCurrentPage]);

  const resetFilters = () => {
    setPriceRange([0, 150000]);
    setSortBy("featured");
    setActiveTab("all");
    updatePage(1);
  };

  return (
    <div className="bg-brand-cream min-h-screen">
      {/* Luxury Wedding Hero Banner */}
      <section className="relative bg-brand-dark py-16 md:py-24 px-4 overflow-hidden border-b border-brand-gold/30">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="max-w-6xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-brand-gold/40 bg-brand-gold/10 text-brand-gold text-xs uppercase tracking-widest font-sans mb-4">
            <Crown size={14} /> Royal Wedding Edit 2026
          </div>
          <h1 className="font-serif text-3xl md:text-5xl lg:text-6xl text-brand-light font-medium tracking-wide mb-4">
            The Wedding Collection
          </h1>
          <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-brand-gold to-transparent mx-auto mb-5" />
          <p className="text-brand-light/75 max-w-2xl mx-auto font-sans text-sm md:text-base leading-relaxed">
            Curated haute couture for the regal couple. Explore royal Bride Lehengas and distinguished Groom Sherwanis tailored in heritage craftsmanship.
          </p>
        </div>
      </section>

      {/* Two Showcase Feature Portals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20 mb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Bride Lehenga Portal */}
          <div className="group relative overflow-hidden bg-brand-dark rounded-none border border-brand-gold/30 hover:border-brand-gold transition-all duration-500 shadow-xl">
            <div className="relative h-64 sm:h-72 overflow-hidden">
              <Image
                src="https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?q=80&w=1000&auto=format&fit=crop"
                alt="Bride Lehenga Couture"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700 opacity-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/40 to-transparent" />
              <div className="absolute top-4 left-4">
                <span className="bg-brand-gold text-brand-dark text-[11px] font-bold tracking-widest uppercase px-3 py-1">
                  For The Bride
                </span>
              </div>
            </div>
            <div className="p-6 relative bg-brand-dark border-t border-brand-gold/20">
              <h2 className="font-serif text-2xl text-brand-light font-medium mb-2 group-hover:text-brand-gold transition-colors">
                Bride Lehenga Collection
              </h2>
              <p className="text-brand-light/70 text-xs sm:text-sm font-sans mb-5 leading-relaxed">
                Opulent zardozi, handwoven silk, and crimson velvet lehengas crafted for memorable pheras and grandeur wedding days.
              </p>
              <Link
                href="/wedding/bride-lehenga"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-gold hover:text-white transition-colors group-hover:translate-x-1 duration-300"
              >
                <span>Explore Bridal Lehengas</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* Groom Sherwani Portal */}
          <div className="group relative overflow-hidden bg-brand-dark rounded-none border border-brand-gold/30 hover:border-brand-gold transition-all duration-500 shadow-xl">
            <div className="relative h-64 sm:h-72 overflow-hidden">
              <Image
                src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?q=80&w=1000&auto=format&fit=crop"
                alt="Groom Sherwani Couture"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700 opacity-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/40 to-transparent" />
              <div className="absolute top-4 left-4">
                <span className="bg-brand-gold text-brand-dark text-[11px] font-bold tracking-widest uppercase px-3 py-1">
                  For The Groom
                </span>
              </div>
            </div>
            <div className="p-6 relative bg-brand-dark border-t border-brand-gold/20">
              <h2 className="font-serif text-2xl text-brand-light font-medium mb-2 group-hover:text-brand-gold transition-colors">
                Groom Sherwani Collection
              </h2>
              <p className="text-brand-light/70 text-xs sm:text-sm font-sans mb-5 leading-relaxed">
                Regal raw silk sherwanis, embroidered bandhgalas, and bespoke royal achkans tailored for dignified royal celebrations.
              </p>
              <Link
                href="/wedding/groom-sherwani"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-gold hover:text-white transition-colors group-hover:translate-x-1 duration-300"
              >
                <span>Explore Groom Sherwanis</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid Section */}
      <section ref={gridTopRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Controls Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-brand-gold/20">
          {/* Subcategory Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
            <button
              onClick={() => { setActiveTab("all"); updatePage(1); }}
              className={`px-4 py-2 text-xs uppercase tracking-widest font-sans transition-all border ${
                activeTab === "all"
                  ? "bg-brand-dark text-brand-gold border-brand-dark shadow-sm"
                  : "bg-white text-brand-dark/70 border-brand-gold/30 hover:border-brand-gold"
              }`}
            >
              All Wedding ({products.length})
            </button>
            <button
              onClick={() => { setActiveTab("bride-lehenga"); updatePage(1); }}
              className={`px-4 py-2 text-xs uppercase tracking-widest font-sans transition-all border ${
                activeTab === "bride-lehenga"
                  ? "bg-brand-dark text-brand-gold border-brand-dark shadow-sm"
                  : "bg-white text-brand-dark/70 border-brand-gold/30 hover:border-brand-gold"
              }`}
            >
              👰 Bride Lehenga
            </button>
            <button
              onClick={() => { setActiveTab("groom-sherwani"); updatePage(1); }}
              className={`px-4 py-2 text-xs uppercase tracking-widest font-sans transition-all border ${
                activeTab === "groom-sherwani"
                  ? "bg-brand-dark text-brand-gold border-brand-dark shadow-sm"
                  : "bg-white text-brand-dark/70 border-brand-gold/30 hover:border-brand-gold"
              }`}
            >
              👑 Groom Sherwani
            </button>
          </div>

          {/* Sort & Mobile Filter */}
          <div className="flex items-center justify-between md:justify-end gap-3">
            <button
              onClick={() => setFilterDrawerOpen(true)}
              className="md:hidden flex items-center gap-1.5 px-3 py-2 border border-brand-gold/40 text-xs text-brand-dark bg-white"
            >
              <SlidersHorizontal size={13} />
              <span>Filter ({filteredProducts.length})</span>
            </button>

            <div className="flex items-center gap-2">
              <ArrowUpDown size={14} className="text-brand-muted hidden sm:block" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  updatePage(1);
                }}
                className="bg-white border border-brand-gold/30 text-brand-dark text-xs py-2 px-3 focus:outline-none focus:border-brand-gold cursor-pointer"
              >
                <option value="featured">Featured First</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pt-8">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden md:block md:col-span-1 space-y-6">
            <div className="bg-white p-5 border border-brand-gold/20 shadow-sm sticky top-24">
              <div className="flex items-center justify-between pb-3 border-b border-brand-gold/20 mb-4">
                <h3 className="font-serif text-base font-semibold text-brand-dark">Price Filter</h3>
                {(priceRange[0] > 0 || priceRange[1] < 150000 || sortBy !== "featured" || activeTab !== "all") && (
                  <button
                    onClick={resetFilters}
                    className="text-[11px] text-brand-gold hover:underline flex items-center gap-1"
                  >
                    <RotateCcw size={11} /> Reset
                  </button>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs text-brand-muted mb-2 font-sans">
                    <span>Up to: ₹{priceRange[1].toLocaleString('en-IN')}</span>
                  </div>
                  <input
                    type="range"
                    min="10000"
                    max="150000"
                    step="5000"
                    value={priceRange[1]}
                    onChange={(e) => {
                      setPriceRange([priceRange[0], parseInt(e.target.value, 10)]);
                      updatePage(1);
                    }}
                    className="w-full accent-brand-gold cursor-pointer"
                  />
                </div>

                <div className="pt-4 border-t border-brand-gold/10">
                  <span className="text-[11px] uppercase tracking-wider text-brand-muted block mb-2 font-medium">
                    Quick Links
                  </span>
                  <div className="flex flex-col gap-1.5 text-xs">
                    <Link href="/wedding/bride-lehenga" className="text-brand-dark hover:text-brand-gold transition-colors py-1">
                      👰 Dedicated Bride Lehenga Page →
                    </Link>
                    <Link href="/wedding/groom-sherwani" className="text-brand-dark hover:text-brand-gold transition-colors py-1">
                      👑 Dedicated Groom Sherwani Page →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* Product Grid Area */}
          <div className="md:col-span-3">
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="animate-pulse bg-white border border-brand-gold/20 aspect-[3/4] flex flex-col justify-end p-4">
                    <div className="h-4 bg-brand-gold/10 rounded mb-2 w-3/4" />
                    <div className="h-4 bg-brand-gold/10 rounded w-1/3" />
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white border border-brand-gold/20 text-center py-16 px-4">
                <Sparkles className="mx-auto text-brand-gold mb-3" size={32} />
                <h3 className="font-serif text-lg text-brand-dark font-medium mb-1">No Wedding Pieces Match Your Filter</h3>
                <p className="text-brand-muted text-xs mb-4">Try adjusting your price filter or select a different category.</p>
                <button
                  onClick={resetFilters}
                  className="px-4 py-2 bg-brand-dark text-brand-gold text-xs uppercase tracking-wider hover:bg-brand-gold hover:text-brand-dark transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
                  {paginatedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-brand-gold/20">
                    <div className="text-xs text-brand-muted font-sans">
                      Showing{" "}
                      <span className="font-semibold text-brand-dark">
                        {(effectiveCurrentPage - 1) * ITEMS_PER_PAGE + 1}
                      </span>{" "}
                      to{" "}
                      <span className="font-semibold text-brand-dark">
                        {Math.min(effectiveCurrentPage * ITEMS_PER_PAGE, filteredProducts.length)}
                      </span>{" "}
                      of{" "}
                      <span className="font-semibold text-brand-dark">{filteredProducts.length}</span> wedding creations
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updatePage(1)}
                        disabled={effectiveCurrentPage === 1}
                        className="p-2 border border-brand-gold/30 text-brand-dark hover:bg-brand-gold/10 disabled:opacity-30 disabled:hover:bg-transparent"
                        aria-label="First page"
                      >
                        <ChevronsLeft size={16} />
                      </button>

                      <button
                        onClick={() => updatePage(effectiveCurrentPage - 1)}
                        disabled={effectiveCurrentPage === 1}
                        className="p-2 border border-brand-gold/30 text-brand-dark hover:bg-brand-gold/10 disabled:opacity-30 disabled:hover:bg-transparent"
                        aria-label="Previous page"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      <div className="flex items-center gap-1 px-1">
                        {[...Array(totalPages)].map((_, idx) => {
                          const pageNum = idx + 1;
                          if (
                            pageNum === 1 || 
                            pageNum === totalPages || 
                            (pageNum >= effectiveCurrentPage - 1 && pageNum <= effectiveCurrentPage + 1)
                          ) {
                            return (
                              <button
                                key={pageNum}
                                onClick={() => updatePage(pageNum)}
                                className={`w-8 h-8 text-xs font-sans font-medium transition-all ${
                                  effectiveCurrentPage === pageNum
                                    ? "bg-brand-dark text-brand-gold border border-brand-dark"
                                    : "border border-brand-gold/30 text-brand-dark hover:border-brand-gold"
                                }`}
                              >
                                {pageNum}
                              </button>
                            );
                          }
                          if (
                            pageNum === effectiveCurrentPage - 2 || 
                            pageNum === effectiveCurrentPage + 2
                          ) {
                            return <span key={pageNum} className="px-1 text-xs text-brand-muted">…</span>;
                          }
                          return null;
                        })}
                      </div>

                      <button
                        onClick={() => updatePage(effectiveCurrentPage + 1)}
                        disabled={effectiveCurrentPage === totalPages}
                        className="p-2 border border-brand-gold/30 text-brand-dark hover:bg-brand-gold/10 disabled:opacity-30 disabled:hover:bg-transparent"
                        aria-label="Next page"
                      >
                        <ChevronRight size={16} />
                      </button>

                      <button
                        onClick={() => updatePage(totalPages)}
                        disabled={effectiveCurrentPage === totalPages}
                        className="p-2 border border-brand-gold/30 text-brand-dark hover:bg-brand-gold/10 disabled:opacity-30 disabled:hover:bg-transparent"
                        aria-label="Last page"
                      >
                        <ChevronsRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      {filterDrawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="w-80 max-w-full bg-brand-light h-full p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-brand-gold/20 mb-6">
                <h3 className="font-serif text-lg font-semibold text-brand-dark">Filter Wedding</h3>
                <button 
                  onClick={() => setFilterDrawerOpen(false)}
                  className="text-brand-dark/60 text-lg hover:text-brand-dark"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-xs font-medium uppercase tracking-wider text-brand-dark block mb-2">
                    Max Price: ₹{priceRange[1].toLocaleString('en-IN')}
                  </label>
                  <input
                    type="range"
                    min="10000"
                    max="150000"
                    step="5000"
                    value={priceRange[1]}
                    onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value, 10)])}
                    className="w-full accent-brand-gold"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-brand-gold/20 flex gap-3">
              <button
                onClick={resetFilters}
                className="flex-1 py-2.5 border border-brand-gold/30 text-xs uppercase tracking-wider text-brand-dark hover:bg-brand-cream"
              >
                Reset
              </button>
              <button
                onClick={() => {
                  setFilterDrawerOpen(false);
                  updatePage(1);
                }}
                className="flex-1 py-2.5 bg-brand-dark text-brand-gold text-xs uppercase tracking-wider hover:bg-brand-gold hover:text-brand-dark"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WeddingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-brand-cream flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-gold/30 border-t-brand-gold rounded-full animate-spin" />
      </div>
    }>
      <WeddingContent />
    </Suspense>
  );
}
