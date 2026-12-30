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
  Sparkles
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

  return (
    <div className="group border border-brand-gold/20 bg-brand-light flex flex-col relative transition-all duration-300 hover:border-brand-gold/60 hover:shadow-lg hover:shadow-brand-gold/5">
      <Link 
        href={`/product/${encodeURIComponent(product.id)}?category=Bride+Lehenga`} 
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
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </Link>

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

      <div className="p-4 flex flex-col flex-grow items-center text-center">
        <div className="flex items-center gap-1 mb-2">
          {[...Array(5)].map((_, i) => (
            <Star 
              key={i} 
              className={`w-3 h-3 ${i < product.rating ? "fill-brand-gold text-brand-gold" : "fill-gray-700 text-gray-700"}`} 
            />
          ))}
        </div>

        <Link 
          href={`/product/${encodeURIComponent(product.id)}?category=Bride+Lehenga`} 
          className="hover:text-brand-gold transition-colors"
        >
          <h3 className="text-sm text-gray-200 font-medium line-clamp-1 mb-2 capitalize group-hover:text-brand-gold">
            {product.name}
          </h3>
        </Link>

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
      <div className="text-gray-400 order-2 md:order-1">
        Showing <span className="text-brand-gold font-semibold">{totalItems === 0 ? 0 : startIndex + 1}</span>–
        <span className="text-brand-gold font-semibold">{Math.min(endIndex, totalItems)}</span> of{" "}
        <span className="text-white font-semibold">{totalItems}</span> bridal lehengas
      </div>

      <div className="flex items-center gap-1.5 order-1 md:order-2 flex-wrap justify-center">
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

function BrideLehengaContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlPage = parseInt(searchParams.get("page") || "1", 10);

  const [products, setProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(isNaN(urlPage) ? 1 : Math.max(1, urlPage));
  const [itemsPerPage, setItemsPerPage] = useState<number>(12);
  const [sortBy, setSortBy] = useState<string>("featured");
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(60000);

  const gridTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchProducts() {
      setIsLoading(true);
      setError("");

      try {
        const res = await fetch("/api/media/bride-lehenga", { next: { revalidate: 300 } });
        if (!res.ok) throw new Error("Failed to load bridal lehenga collection");
        const data = await res.json();

        const mapped = (data.media || []).map((mediaItem: any, index: number) => ({
          id: mediaItem.public_id,
          name: "Bridal " + mediaItem.public_id.split('/').pop().replace(/-/g, ' ').replace(/_/g, ' '),
          price: 18999 + (index * 2500),
          mrp: 29999 + (index * 3000),
          image: mediaItem.secure_url.replace("/upload/", "/upload/f_auto,q_auto,w_500/"),
          rating: 5,
        }));

        setProducts(mapped);
      } catch (err: any) {
        setError(err.message || "Failed to load bridal products");
      } finally {
        setIsLoading(false);
      }
    }

    fetchProducts();
  }, []);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (gridTopRef.current) {
      gridTopRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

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

  const filteredAndSortedProducts = useMemo(() => {
    let result = products.filter(
      (product) => product.price >= minPrice && product.price <= maxPrice
    );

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
        break;
    }

    return result;
  }, [products, minPrice, maxPrice, sortBy]);

  const totalItems = filteredAndSortedProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const displayProducts = filteredAndSortedProducts.slice(startIndex, endIndex);

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 text-gray-200">
      {/* Banner / Header */}
      <div className="border border-brand-gold/20 bg-brand-light/30 p-8 md:p-12 mb-8 rounded relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 text-brand-gold text-xs uppercase tracking-[0.2em] mb-3">
            <Sparkles className="w-4 h-4" /> Wedding Edition &bull; 100% Pure Silk
          </div>
          <h1 className="text-3xl md:text-5xl font-serif text-white tracking-widest uppercase mb-4">
            BRIDE LEHENGA
          </h1>
          <p className="text-sm text-gray-300 font-light leading-relaxed mb-6">
            Heritage bridal lehengas crafted for the bride who envisions pure luxury. Embellished with authentic golden zari, sequins, and heritage hand embroidery from Patiala.
          </p>
          <div className="flex flex-wrap gap-4 text-xs">
            <Link 
              href="/wedding" 
              className="border border-brand-gold/40 text-brand-gold px-4 py-2 hover:bg-brand-gold hover:text-brand-dark transition-colors"
            >
              &larr; View Wedding Collection
            </Link>
            <Link 
              href="/wedding/groom-sherwani" 
              className="border border-brand-gold/40 text-gray-300 px-4 py-2 hover:text-brand-gold hover:border-brand-gold transition-colors"
            >
              Shop Groom Sherwani &rarr;
            </Link>
            <Link 
              href="/products?category=lehenga" 
              className="border border-brand-gold/40 text-gray-400 px-4 py-2 hover:text-brand-gold transition-colors"
            >
              Looking for Partywear Lehenga? &rarr;
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 relative items-start">
        {/* Sidebar Filters */}
        <div className="w-full md:w-64 flex-shrink-0 sticky top-28 hidden md:block">
          <div className="flex items-center justify-between border-b border-brand-gold/20 pb-2 mb-6">
            <h2 className="font-serif text-brand-gold text-lg flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" /> FILTERS
            </h2>
            {(minPrice > 0 || maxPrice < 60000) && (
              <button 
                onClick={() => handleFilterChange(0, 60000)}
                className="text-[11px] text-brand-gold hover:text-white flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>

          <div className="mb-6">
            <h3 className="font-bold text-sm mb-3 tracking-wider text-white">WEDDING SECTIONS</h3>
            <div className="space-y-2 text-xs text-gray-400">
              <Link href="/wedding" className="block py-1 px-2 rounded hover:text-brand-gold transition-colors">
                All Wedding Collection
              </Link>
              <Link href="/wedding/bride-lehenga" className="block py-1 px-2 rounded text-brand-gold font-bold bg-brand-gold/10 border-l-2 border-brand-gold">
                Bride Lehenga (Exclusive)
              </Link>
              <Link href="/wedding/groom-sherwani" className="block py-1 px-2 rounded hover:text-brand-gold transition-colors">
                Groom Sherwani
              </Link>
              <Link href="/products?category=lehenga" className="block py-1 px-2 rounded text-gray-500 hover:text-gray-300 transition-colors">
                Partywear Lehengas &rarr;
              </Link>
            </div>
          </div>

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
                max="60000" 
                step="1000"
                value={maxPrice}
                onChange={(e) => handleFilterChange(minPrice, Number(e.target.value))}
                className="w-full accent-brand-gold h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          <div className="p-4 border border-brand-gold/20 bg-brand-light/20 rounded text-center text-xs text-gray-400 space-y-2">
            <p className="text-brand-gold font-serif">100% TESTED REAL SILK</p>
            <p className="text-[11px] font-light">Custom bridal consultations on video call</p>
            <a 
              href="https://wa.me/918005719979?text=Hi%20Naveen%20Lehngas,%20I%20want%20to%20book%20a%20Bridal%20Lehenga%20video%20consultation" 
              target="_blank" 
              rel="noreferrer"
              className="inline-block mt-2 text-[10px] uppercase font-bold text-brand-gold border border-brand-gold px-3 py-1 hover:bg-brand-gold hover:text-brand-dark transition-colors"
            >
              Book Video Call
            </a>
          </div>
        </div>

        {/* Product Grid Area */}
        <div className="flex-1 w-full" ref={gridTopRef}>
          <div className="flex flex-wrap justify-between items-center mb-6 pb-3 border-b border-brand-gold/15 gap-4 text-xs text-gray-400">
            <div className="text-gray-400">
              Showing <span className="text-brand-gold font-semibold">{totalItems === 0 ? 0 : startIndex + 1}</span>–
              <span className="text-brand-gold font-semibold">{Math.min(endIndex, totalItems)}</span> of{" "}
              <span className="text-white font-semibold">{totalItems}</span> exclusive bridal lehengas
            </div>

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

          {isLoading ? (
            <ProductSkeletonGrid count={itemsPerPage} />
          ) : error ? (
            <div className="text-center py-20 border border-red-500/30 bg-red-950/20 rounded p-8">
              <p className="text-red-400 text-sm mb-4">{error}</p>
            </div>
          ) : filteredAndSortedProducts.length === 0 ? (
            <div className="text-center py-20 border border-brand-gold/20 bg-brand-light/20 rounded p-8 flex flex-col items-center">
              <p className="text-gray-300 mb-2">No bridal lehengas match this filter range.</p>
              <button 
                onClick={() => handleFilterChange(0, 60000)}
                className="border border-brand-gold text-brand-gold px-6 py-2 text-xs uppercase tracking-wider hover:bg-brand-gold hover:text-brand-dark transition-colors mt-4"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
                {displayProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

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

export default function BrideLehengaPage() {
  return (
    <Suspense 
      fallback={
        <div className="container mx-auto px-4 md:px-8 py-16">
          <ProductSkeletonGrid count={12} />
        </div>
      }
    >
      <BrideLehengaContent />
    </Suspense>
  );
}
