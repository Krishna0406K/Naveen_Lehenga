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
  RotateCcw 
} from "lucide-react";
import { useCart } from "@/context/CartContext";

// Lazy-loaded Product Card with Image Shimmer and Interaction Feedback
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

  const productUrl = `/product/${encodeURIComponent(product.id)}${product.category ? `?category=${encodeURIComponent(product.category)}` : ''}`;

  return (
    <div className="group border border-brand-gold/20 bg-brand-light flex flex-col relative transition-all duration-300 hover:border-brand-gold/60 hover:shadow-lg hover:shadow-brand-gold/5">
      <Link 
        href={productUrl} 
        className="block relative aspect-[3/4] overflow-hidden bg-brand-dark/40"
      >
        {/* Shimmer skeleton while image is downloading */}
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

        {/* Subtle gradient vignette overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </Link>

      {/* Wishlist toggle */}
      <button 
        onClick={() => setIsWishlisted(!isWishlisted)}
        aria-label="Save to Wishlist"
        className={`absolute top-3 left-3 p-1.5 rounded-full backdrop-blur-sm transition-all duration-200 z-10 ${
          isWishlisted 
            ? "text-red-500 bg-black/40 scale-110" 
            : "text-brand-gold hover:text-white bg-black/30 hover:bg-black/50"
        }`}
      >
        <Heart className={`w-4 h-4 ${isWishlisted ? "fill-red-500" : ""}`} />
      </button>

      {/* Product Information */}
      <div className="p-4 flex flex-col flex-grow items-center text-center">
        {/* Star Rating */}
        <div className="flex items-center gap-1 mb-2">
          {[...Array(5)].map((_, i) => (
            <Star 
              key={i} 
              className={`w-3 h-3 ${i < product.rating ? "fill-brand-gold text-brand-gold" : "fill-gray-700 text-gray-700"}`} 
            />
          ))}
        </div>

        {/* Title */}
        <Link 
          href={productUrl} 
          className="hover:text-brand-gold transition-colors"
        >
          <h3 className="text-sm text-gray-200 font-medium line-clamp-1 mb-2 capitalize group-hover:text-brand-gold">
            {product.name}
          </h3>
        </Link>

        {/* Price */}
        <div className="flex items-center justify-center gap-2 mb-4">
          <span className="text-brand-gold font-bold text-sm">
            ₹ {product.price.toLocaleString("en-IN")}
          </span>
          {product.mrp && (
            <span className="text-xs text-gray-500 line-through">
              ₹ {product.mrp.toLocaleString("en-IN")}
            </span>
          )}
        </div>

        {/* Action Button */}
        <button 
          onClick={handleAddToCart}
          className={`w-full mt-auto border py-2 text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-300 ${
            isAdded
              ? "bg-emerald-600 text-white border-emerald-600 font-bold"
              : "border-brand-gold/50 text-brand-gold hover:bg-brand-gold hover:text-brand-dark font-medium"
          }`}
        >
          {isAdded ? (
            <>
              Added <Check className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Add To Cart <ShoppingCart className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// 12-Card Responsive Skeleton Grid for Instant Shimmer Loading
function ProductSkeletonGrid({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="border border-brand-gold/15 bg-brand-light/30 flex flex-col animate-pulse">
          <div className="aspect-[3/4] bg-brand-dark/60 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-brand-gold/5 to-transparent animate-pulse" />
          </div>
          <div className="p-4 flex flex-col items-center gap-2.5">
            <div className="flex gap-1">
              {[...Array(5)].map((_, s) => (
                <div key={s} className="w-3 h-3 bg-gray-800 rounded-full" />
              ))}
            </div>
            <div className="h-3.5 w-3/4 bg-gray-800 rounded mt-1" />
            <div className="h-4 w-1/3 bg-brand-gold/20 rounded" />
            <div className="h-8 w-full bg-brand-gold/10 border border-brand-gold/20 rounded mt-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

// Full Luxury Pagination Controls
function PaginationControls({
  currentPage,
  totalPages,
  onPageChange,
  itemsPerPage,
  onItemsPerPageChange,
  totalItems,
  startIndex,
  endIndex
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  itemsPerPage: number;
  onItemsPerPageChange: (val: number) => void;
  totalItems: number;
  startIndex: number;
  endIndex: number;
}) {
  // Generate smart page numbers with ellipsis
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("...");
      
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);

      if (currentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="mt-12 pt-6 border-t border-brand-gold/20 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-gray-300">
      {/* Product Count Text */}
      <div className="text-gray-400 order-2 md:order-1">
        Showing <span className="text-brand-gold font-semibold">{totalItems === 0 ? 0 : startIndex + 1}</span>–
        <span className="text-brand-gold font-semibold">{Math.min(endIndex, totalItems)}</span> of{" "}
        <span className="text-white font-semibold">{totalItems}</span> products
      </div>

      {/* Numbered Page Buttons */}
      <div className="flex items-center gap-1.5 order-1 md:order-2 flex-wrap justify-center">
        {/* First & Previous */}
        <button
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          aria-label="First page"
          className="p-2 border border-brand-gold/20 rounded hover:border-brand-gold disabled:opacity-30 disabled:pointer-events-none transition-colors"
          title="First Page"
        >
          <ChevronsLeft className="w-4 h-4 text-brand-gold" />
        </button>
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
          className="px-3 py-1.5 border border-brand-gold/20 rounded hover:border-brand-gold disabled:opacity-30 disabled:pointer-events-none transition-colors flex items-center gap-1 text-brand-gold"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {/* Numeric Page Buttons */}
        {getPageNumbers().map((page, idx) => {
          if (page === "...") {
            return (
              <span key={`ellipsis-${idx}`} className="px-2 text-gray-500 select-none">
                ...
              </span>
            );
          }
          const num = Number(page);
          const isActive = num === currentPage;
          return (
            <button
              key={num}
              onClick={() => onPageChange(num)}
              className={`min-w-[34px] h-[32px] px-2.5 rounded font-medium transition-all duration-200 ${
                isActive
                  ? "bg-brand-gold text-brand-dark font-bold shadow-md shadow-brand-gold/20 scale-105"
                  : "border border-brand-gold/20 text-gray-300 hover:border-brand-gold hover:text-white"
              }`}
            >
              {num}
            </button>
          );
        })}

        {/* Next & Last */}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
          className="px-3 py-1.5 border border-brand-gold/20 rounded hover:border-brand-gold disabled:opacity-30 disabled:pointer-events-none transition-colors flex items-center gap-1 text-brand-gold"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          aria-label="Last page"
          className="p-2 border border-brand-gold/20 rounded hover:border-brand-gold disabled:opacity-30 disabled:pointer-events-none transition-colors"
          title="Last Page"
        >
          <ChevronsRight className="w-4 h-4 text-brand-gold" />
        </button>
      </div>

      {/* Items Per Page Selector */}
      <div className="flex items-center gap-2 order-3">
        <span className="text-gray-400">Per page:</span>
        <div className="flex border border-brand-gold/30 rounded overflow-hidden">
          {[12, 24, 36].map((size) => (
            <button
              key={size}
              onClick={() => onItemsPerPageChange(size)}
              className={`px-2.5 py-1 text-xs transition-colors ${
                itemsPerPage === size
                  ? "bg-brand-gold text-brand-dark font-bold"
                  : "text-gray-400 hover:text-white bg-transparent"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProductsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const rawCategory = searchParams.get("category");
  const searchParam = (searchParams.get("search") || searchParams.get("q") || "").trim();
  const categoryParam = rawCategory || (searchParam ? "all" : "sarees");
  const urlPage = parseInt(searchParams.get("page") || "1", 10);

  // Auto-redirect deprecated sherwani query param to dedicated groom sherwani page
  useEffect(() => {
    if (categoryParam === "sherwani") {
      router.replace("/wedding/groom-sherwani");
    }
  }, [categoryParam, router]);

  const [products, setProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(isNaN(urlPage) ? 1 : Math.max(1, urlPage));
  const [itemsPerPage, setItemsPerPage] = useState<number>(12);

  // Sorting state
  const [sortBy, setSortBy] = useState<string>("featured");

  // Price filter states
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(20000);

  // Client-side cache to make back-and-forth category browsing instant
  const clientCache = useRef<Record<string, any[]>>({});
  const gridTopRef = useRef<HTMLDivElement>(null);

  // Fetch category products
  useEffect(() => {
    let isSubscribed = true;

    async function fetchProducts() {
      setIsLoading(true);
      setError("");

      try {
        const res = await fetch(`/api/media/${categoryParam}`, {
          cache: "no-store"
        });
        if (!res.ok) throw new Error("Failed to fetch media");
        const data = await res.json();
        
        // Map cloudinary media and database products to product format with optimized image size
        const mapped = (data.media || data.products || []).map((mediaItem: any, index: number) => ({
          id: mediaItem.public_id || mediaItem.id,
          name: mediaItem.title || mediaItem.name || mediaItem.public_id.split('/').pop().replace(/-/g, ' ').replace(/_/g, ' '),
          category: mediaItem.category || categoryParam,
          price: mediaItem.price !== undefined ? Number(mediaItem.price) : 2999 + (index * 500),
          mrp: mediaItem.mrp !== undefined ? Number(mediaItem.mrp) : 4999 + (index * 600),
          // Cloudinary high-speed responsive transformation: automatic WebP/AVIF format, auto quality, max width 500px
          image: (mediaItem.secure_url || mediaItem.image || "").replace("/upload/", "/upload/f_auto,q_auto,w_500/"),
          rating: mediaItem.rating || (4 + (index % 2)),
          fabric: mediaItem.fabric,
        }));

        if (isSubscribed) {
          setProducts(mapped);
        }
      } catch (err: any) {
        if (isSubscribed) {
          setError(err.message || "Failed to load products");
        }
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    }

    fetchProducts();
    // Reset page to 1 when category changes
    setCurrentPage(1);

    const handleProductSync = () => {
      fetchProducts();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('naveen_products_updated', handleProductSync);
      window.addEventListener('storage', handleProductSync);
    }

    return () => {
      isSubscribed = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('naveen_products_updated', handleProductSync);
        window.removeEventListener('storage', handleProductSync);
      }
    };
  }, [categoryParam]);

  // Synchronize currentPage with URL parameter
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    
    // Smooth scroll to top of product list
    if (gridTopRef.current) {
      gridTopRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // Update URL query string without reloading page
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  // Reset page when price filter or sort changes
  const handleFilterChange = (newMin: number, newMax: number) => {
    setMinPrice(newMin);
    setMaxPrice(newMax);
    setCurrentPage(1);
  };

  const handleSortChange = (newSort: string) => {
    setSortBy(newSort);
    setCurrentPage(1);
  };

  const handleItemsPerPageChange = (newLimit: number) => {
    setItemsPerPage(newLimit);
    setCurrentPage(1);
  };

  // Filter and Sort Pipeline
  const filteredAndSortedProducts = useMemo(() => {
    let result = products.filter((product) => {
      const matchesPrice = product.price >= minPrice && product.price <= maxPrice;
      if (!matchesPrice) return false;

      if (searchParam) {
        const q = searchParam.toLowerCase();
        const name = (product.name || "").toLowerCase();
        const cat = (product.category || "").toLowerCase();
        const fab = (product.fabric || "").toLowerCase();
        const desc = (product.description || "").toLowerCase();
        const id = (product.id || "").toString().toLowerCase();
        return name.includes(q) || cat.includes(q) || fab.includes(q) || desc.includes(q) || id.includes(q);
      }
      return true;
    });

    switch (sortBy) {
      case "price-low":
        result.sort((a, b) => a.price - b.price);
        break;
      case "price-high":
        result.sort((a, b) => b.price - a.price);
        break;
      case "name-asc":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "name-desc":
        result.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case "rating-high":
        result.sort((a, b) => b.rating - a.rating);
        break;
      default:
        // 'featured' keeps default order
        break;
    }

    return result;
  }, [products, minPrice, maxPrice, sortBy, searchParam]);

  // Compute pagination slices
  const totalItems = filteredAndSortedProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  // Active products for current page
  const displayProducts = filteredAndSortedProducts.slice(startIndex, endIndex);

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 text-gray-200">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-brand-gold/20 pb-4 mb-8 gap-2">
        <div>
          <h1 className="text-2xl font-serif text-brand-gold tracking-widest uppercase flex items-center gap-2">
            {searchParam ? (
              <span>Search: &ldquo;{searchParam}&rdquo;</span>
            ) : (
              <span>{categoryParam === "all" ? "All" : categoryParam} Collections</span>
            )}
            {!isLoading && (
              <span className="text-xs font-sans text-gray-400 font-normal lowercase tracking-normal">
                ({totalItems} items)
              </span>
            )}
          </h1>
          {searchParam && (
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-xs text-gray-400">Filtering results for &ldquo;{searchParam}&rdquo;</span>
              <button
                onClick={() => {
                  const p = new URLSearchParams(searchParams.toString());
                  p.delete("search");
                  p.delete("q");
                  router.push(`${pathname}?${p.toString()}`);
                }}
                className="text-[11px] text-brand-gold hover:text-white underline ml-2 transition-colors"
              >
                Clear Search
              </button>
            </div>
          )}
        </div>
        <div className="text-[10px] uppercase tracking-wider text-gray-400">
          Home / Collections {searchParam ? `/ Search: ${searchParam}` : `/ ${categoryParam}`}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 relative items-start">
        {/* Sidebar Filters */}
        <div className="w-full md:w-64 flex-shrink-0 sticky top-28 hidden md:block">
          <div className="flex items-center justify-between border-b border-brand-gold/20 pb-2 mb-6">
            <h2 className="font-serif text-brand-gold text-lg flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" /> FILTERS
            </h2>
            {(minPrice > 0 || maxPrice < 20000) && (
              <button 
                onClick={() => handleFilterChange(0, 20000)}
                className="text-[11px] text-brand-gold hover:text-white flex items-center gap-1 transition-colors"
                title="Reset filters"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>

          {/* Category Links */}
          <div className="mb-6">
            <h3 className="font-bold text-sm mb-3 tracking-wider text-white">CATEGORY</h3>
            <div className="space-y-2 text-xs text-gray-400">
              {[
                { id: "sarees", name: "Sarees" },
                { id: "suits", name: "Suits" },
                { id: "lehenga", name: "Lehenga" },
                { id: "kurtis", name: "Kurtis" },
                { id: "dupattas", name: "Dupattas" },
                { id: "fulkaris", name: "Fulkaris" },
              ].map((cat) => (
                <Link
                  key={cat.id}
                  href={`/products?category=${cat.id}`}
                  className={`flex items-center justify-between py-1 px-2 rounded hover:text-brand-gold hover:bg-brand-gold/5 transition-all ${
                    categoryParam === cat.id ? "text-brand-gold font-semibold bg-brand-gold/10 border-l-2 border-brand-gold" : ""
                  }`}
                >
                  <span>{cat.name}</span>
                </Link>
              ))}
            </div>

            {/* Wedding Couture Section */}
            <div className="mt-5 pt-4 border-t border-brand-gold/20">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="font-bold text-xs uppercase tracking-wider text-brand-gold">
                  WEDDING COUTURE
                </h3>
                <Link href="/wedding" className="text-[10px] text-brand-gold hover:underline">
                  All
                </Link>
              </div>
              <div className="space-y-1.5 text-xs text-gray-300">
                <Link
                  href="/wedding/bride-lehenga"
                  className="flex items-center justify-between py-1 px-2 rounded hover:text-brand-gold hover:bg-brand-gold/5 transition-all group"
                >
                  <span>👰 Bride Lehenga</span>
                  <span className="text-[10px] text-brand-gold/60 group-hover:text-brand-gold">→</span>
                </Link>
                <Link
                  href="/wedding/groom-sherwani"
                  className="flex items-center justify-between py-1 px-2 rounded hover:text-brand-gold hover:bg-brand-gold/5 transition-all group"
                >
                  <span>👑 Groom Sherwani</span>
                  <span className="text-[10px] text-brand-gold/60 group-hover:text-brand-gold">→</span>
                </Link>
              </div>
            </div>
          </div>
          
          {/* Price Range Filter */}
          <div className="mb-6 bg-brand-light/30 border border-brand-gold/15 p-4 rounded">
            <h3 className="font-bold text-sm mb-3 tracking-wider text-white">PRICE RANGE</h3>
            <div className="space-y-4 text-xs text-gray-400">
              <div className="flex justify-between font-medium text-white">
                <span>₹{minPrice.toLocaleString("en-IN")}</span>
                <span>₹{maxPrice.toLocaleString("en-IN")}+</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="20000" 
                step="500"
                value={maxPrice}
                onChange={(e) => handleFilterChange(minPrice, Number(e.target.value))}
                className="w-full accent-brand-gold h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex items-center gap-2">
                <input 
                  type="number" 
                  placeholder="Min" 
                  value={minPrice}
                  onChange={(e) => handleFilterChange(Number(e.target.value), maxPrice)}
                  className="w-full bg-brand-light border border-brand-gold/30 rounded px-2 py-1 text-white text-xs outline-none focus:border-brand-gold" 
                />
                <span>-</span>
                <input 
                  type="number" 
                  placeholder="Max" 
                  value={maxPrice}
                  onChange={(e) => handleFilterChange(minPrice, Number(e.target.value))}
                  className="w-full bg-brand-light border border-brand-gold/30 rounded px-2 py-1 text-white text-xs outline-none focus:border-brand-gold" 
                />
              </div>
            </div>
          </div>

          {/* Quick Perks Badge */}
          <div className="p-4 border border-brand-gold/20 bg-brand-light/20 rounded text-center text-xs text-gray-400 space-y-2">
            <p className="text-brand-gold font-serif">100% PURE SILK GUARANTEED</p>
            <p className="text-[11px] font-light">Free delivery on orders over ₹9,999</p>
          </div>
        </div>

        {/* Mobile Horizontal Categories */}
        <div className="w-full md:hidden mb-4">
          <h2 className="font-serif text-brand-gold text-lg mb-2 border-b border-brand-gold/20 pb-2">CATEGORIES</h2>
          <div className="flex gap-2 text-xs overflow-x-auto pb-2 no-scrollbar">
            {[
              { id: "sarees", name: "Sarees", href: "/products?category=sarees" },
              { id: "suits", name: "Suits", href: "/products?category=suits" },
              { id: "lehenga", name: "Lehenga", href: "/products?category=lehenga" },
              { id: "kurtis", name: "Kurtis", href: "/products?category=kurtis" },
              { id: "dupattas", name: "Dupattas", href: "/products?category=dupattas" },
              { id: "fulkaris", name: "Fulkaris", href: "/products?category=fulkaris" },
              { id: "wedding", name: "💍 All Wedding", href: "/wedding" },
              { id: "bride-lehenga", name: "👰 Bride Lehenga", href: "/wedding/bride-lehenga" },
              { id: "groom-sherwani", name: "👑 Groom Sherwani", href: "/wedding/groom-sherwani" },
            ].map((cat) => (
              <Link 
                key={cat.id}
                href={cat.href} 
                className={`px-3 py-1.5 rounded border whitespace-nowrap transition-colors ${
                  categoryParam === cat.id 
                    ? "text-brand-dark bg-brand-gold border-brand-gold font-bold" 
                    : "border-brand-gold/30 text-gray-300 hover:text-brand-gold"
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Product Grid Area */}
        <div className="flex-1 w-full" ref={gridTopRef}>
          {/* Top Bar for Sort and Count */}
          <div className="flex flex-wrap justify-between items-center mb-6 pb-3 border-b border-brand-gold/15 gap-4 text-xs text-gray-400">
            <div className="text-gray-400">
              Showing <span className="text-brand-gold font-semibold">{totalItems === 0 ? 0 : startIndex + 1}</span>–
              <span className="text-brand-gold font-semibold">{Math.min(endIndex, totalItems)}</span> of{" "}
              <span className="text-white font-semibold">{totalItems}</span> products
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 ml-auto">
              <ArrowUpDown className="w-3.5 h-3.5 text-brand-gold" />
              <span className="uppercase tracking-wider">Sort by:</span>
              <select 
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="bg-brand-dark border border-brand-gold/30 outline-none px-2 py-1 text-white cursor-pointer rounded text-xs focus:border-brand-gold"
              >
                <option value="featured">Featured Collection</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name-asc">Alphabetically: A–Z</option>
                <option value="name-desc">Alphabetically: Z–A</option>
                <option value="rating-high">Highest Rated</option>
              </select>
            </div>
          </div>

          {/* Product Grid or Skeletons */}
          {isLoading ? (
            <ProductSkeletonGrid count={itemsPerPage} />
          ) : error ? (
            <div className="text-center py-20 border border-red-500/30 bg-red-950/20 rounded p-8">
              <p className="text-red-400 text-sm mb-4">{error}</p>
              <button 
                onClick={() => router.refresh()}
                className="border border-brand-gold text-brand-gold px-4 py-2 text-xs uppercase tracking-wider hover:bg-brand-gold hover:text-brand-dark transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : filteredAndSortedProducts.length === 0 ? (
            <div className="text-center py-20 border border-brand-gold/20 bg-brand-light/20 rounded p-8 flex flex-col items-center">
              <p className="text-gray-300 mb-2">
                {searchParam
                  ? `No products found matching "${searchParam}".`
                  : "No products found matching these filters."}
              </p>
              <p className="text-xs text-gray-500 mb-6">
                {searchParam
                  ? "Try checking your spelling, using broader search terms, or exploring our full collections."
                  : "Try widening your price range or exploring other categories."}
              </p>
              <div className="flex gap-3">
                {searchParam ? (
                  <Link
                    href="/products"
                    className="border border-brand-gold text-brand-gold px-6 py-2 text-xs uppercase tracking-wider hover:bg-brand-gold hover:text-brand-dark transition-colors"
                  >
                    View All Collections
                  </Link>
                ) : (
                  <button 
                    onClick={() => handleFilterChange(0, 20000)}
                    className="border border-brand-gold text-brand-gold px-6 py-2 text-xs uppercase tracking-wider hover:bg-brand-gold hover:text-brand-dark transition-colors"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Product Cards Grid with Next.js Image Lazy Loading */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
                {displayProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Standard Numbered Luxury Pagination Controls */}
              <PaginationControls
                currentPage={safeCurrentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                itemsPerPage={itemsPerPage}
                onItemsPerPageChange={handleItemsPerPageChange}
                totalItems={totalItems}
                startIndex={startIndex}
                endIndex={endIndex}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense 
      fallback={
        <div className="container mx-auto px-4 md:px-8 py-16">
          <ProductSkeletonGrid count={12} />
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}

