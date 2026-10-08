"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Star, Heart, ShoppingCart, Loader2 } from "lucide-react";
import { useCart } from "@/context/CartContext";

function ProductsContent() {
  const { addToCart } = useCart();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category") || "sarees";
  
  const [products, setProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Price filter states
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(20000);

  useEffect(() => {
    async function fetchProducts() {
      setIsLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/media/${categoryParam}`, { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to fetch media");
        const data = await res.json();
        
        // Map cloudinary media to product format
        const mapped = data.media.map((mediaItem: any, index: number) => ({
          id: mediaItem.public_id,
          name: mediaItem.public_id.split('/').pop().replace(/-/g, ' ').replace(/_/g, ' '),
          price: 2999 + (index * 500), // Dummy price for demo
          image: mediaItem.secure_url.replace("/upload/", "/upload/f_auto,q_auto,w_400/"), // Cloudinary optimization
          rating: 4 + (index % 2),
        }));
        setProducts(mapped);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }

    fetchProducts();
  }, [categoryParam]);

  // Filter products by price
  const filteredProducts = products.filter(
    (product) => product.price >= minPrice && product.price <= maxPrice
  );

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 text-gray-200">
      {/* Breadcrumb & Header */}
      <div className="flex justify-between items-center border-b border-brand-gold/20 pb-4 mb-8">
        <h1 className="text-2xl font-serif text-brand-gold tracking-widest uppercase">{categoryParam} COLLECTIONS</h1>
        <div className="text-[10px] uppercase tracking-wider text-gray-400">Home / {categoryParam}</div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 relative items-start">
        {/* Sidebar Filters */}
        <div className="w-full md:w-64 flex-shrink-0 sticky top-28 hidden md:block">
          <h2 className="font-serif text-brand-gold text-lg mb-6 border-b border-brand-gold/20 pb-2">FILTERS</h2>

          {/* Category */}
          <div className="mb-6">
            <h3 className="font-bold text-sm mb-3 tracking-wider text-white">CATEGORY</h3>
            <div className="space-y-2 text-xs text-gray-400">
              <Link href="/products?category=sarees" className={`block hover:text-brand-gold transition-colors ${categoryParam === 'sarees' ? 'text-brand-gold' : ''}`}>Sarees</Link>
              <Link href="/products?category=suits" className={`block hover:text-brand-gold transition-colors ${categoryParam === 'suits' ? 'text-brand-gold' : ''}`}>Suits</Link>
              <Link href="/products?category=lehenga" className={`block hover:text-brand-gold transition-colors ${categoryParam === 'lehenga' ? 'text-brand-gold' : ''}`}>Lehenga</Link>
              <Link href="/products?category=kurtis" className={`block hover:text-brand-gold transition-colors ${categoryParam === 'kurtis' ? 'text-brand-gold' : ''}`}>Kurtis</Link>
              <Link href="/products?category=dupattas" className={`block hover:text-brand-gold transition-colors ${categoryParam === 'dupattas' ? 'text-brand-gold' : ''}`}>Dupattas</Link>
              <Link href="/products?category=fulkaris" className={`block hover:text-brand-gold transition-colors ${categoryParam === 'fulkaris' ? 'text-brand-gold' : ''}`}>Fulkaris</Link>
              <Link href="/products?category=sherwani" className={`block hover:text-brand-gold transition-colors ${categoryParam === 'sherwani' ? 'text-brand-gold' : ''}`}>Sherwani</Link>
            </div>
          </div>
          
          {/* Price Range */}
          <div className="mb-6">
            <h3 className="font-bold text-sm mb-3 tracking-wider text-white">PRICE RANGE</h3>
            <div className="space-y-4 text-xs text-gray-400">
              <div className="flex justify-between">
                <span>₹{minPrice}</span>
                <span>₹{maxPrice}+</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="20000" 
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-brand-gold h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex items-center gap-2">
                <input 
                  type="number" 
                  placeholder="Min" 
                  value={minPrice}
                  onChange={(e) => setMinPrice(Number(e.target.value))}
                  className="w-full bg-brand-light border border-brand-gold/30 rounded px-2 py-1 text-white outline-none" 
                />
                <span>-</span>
                <input 
                  type="number" 
                  placeholder="Max" 
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full bg-brand-light border border-brand-gold/30 rounded px-2 py-1 text-white outline-none" 
                />
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Sidebar Toggle (for completeness) */}
        {/* Mobile Sidebar Toggle (for completeness) */}
        <div className="w-full md:hidden mb-4">
           <h2 className="font-serif text-brand-gold text-lg mb-2 border-b border-brand-gold/20 pb-2">FILTERS</h2>
           {/* Mobile view just shows categories quickly */}
           <div className="flex gap-4 text-xs overflow-x-auto pb-2 no-scrollbar">
              <Link href="/products?category=sarees" className={`hover:text-brand-gold whitespace-nowrap ${categoryParam === 'sarees' ? 'text-brand-gold border-b border-brand-gold' : 'text-gray-400'}`}>Sarees</Link>
              <Link href="/products?category=suits" className={`hover:text-brand-gold whitespace-nowrap ${categoryParam === 'suits' ? 'text-brand-gold border-b border-brand-gold' : 'text-gray-400'}`}>Suits</Link>
              <Link href="/products?category=lehenga" className={`hover:text-brand-gold whitespace-nowrap ${categoryParam === 'lehenga' ? 'text-brand-gold border-b border-brand-gold' : 'text-gray-400'}`}>Lehenga</Link>
              <Link href="/products?category=kurtis" className={`hover:text-brand-gold whitespace-nowrap ${categoryParam === 'kurtis' ? 'text-brand-gold border-b border-brand-gold' : 'text-gray-400'}`}>Kurtis</Link>
              <Link href="/products?category=dupattas" className={`hover:text-brand-gold whitespace-nowrap ${categoryParam === 'dupattas' ? 'text-brand-gold border-b border-brand-gold' : 'text-gray-400'}`}>Dupattas</Link>
              <Link href="/products?category=fulkaris" className={`hover:text-brand-gold whitespace-nowrap ${categoryParam === 'fulkaris' ? 'text-brand-gold border-b border-brand-gold' : 'text-gray-400'}`}>Fulkaris</Link>
              <Link href="/products?category=sherwani" className={`hover:text-brand-gold whitespace-nowrap ${categoryParam === 'sherwani' ? 'text-brand-gold border-b border-brand-gold' : 'text-gray-400'}`}>Sherwani</Link>
           </div>
        </div>

        {/* Product Grid Area */}
        <div className="flex-1">
          {/* Top Bar for Sort */}
          <div className="flex justify-end items-center mb-6 text-xs text-gray-400">
            <div className="flex items-center gap-2">
              <span className="uppercase tracking-wider">Sort by:</span>
              <select className="bg-transparent border border-brand-gold/30 outline-none p-1 text-white cursor-pointer rounded">
                <option className="bg-brand-dark">Alphabetically, A-Z</option>
                <option className="bg-brand-dark">Price, low to high</option>
                <option className="bg-brand-dark">Price, high to low</option>
              </select>
            </div>
          </div>

          {/* Grid */}
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="w-8 h-8 text-brand-gold animate-spin" />
            </div>
          ) : error ? (
            <div className="text-red-400 flex justify-center items-center h-64">{error}</div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-gray-400 flex justify-center items-center h-64">No products found matching these filters.</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
              {filteredProducts.map(product => (
                <div key={product.id} className="group border border-brand-gold/20 bg-brand-light flex flex-col relative">
                  <Link href={`/product/${encodeURIComponent(product.id)}`} className="block relative aspect-[3/4] overflow-hidden">
                    <Image 
                      src={product.image}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      loading="lazy"
                      className="object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                  </Link>
                  <button className="absolute top-3 left-3 text-brand-gold hover:text-white z-10">
                    <Heart className="w-5 h-5" />
                  </button>
                  
                  <div className="p-4 flex flex-col flex-grow items-center text-center">
                    <div className="flex items-center gap-1 mb-2">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < product.rating ? "fill-brand-gold text-brand-gold" : "fill-gray-600 text-gray-600"}`} />
                      ))}
                    </div>
                    <Link href={`/product/${encodeURIComponent(product.id)}`} className="hover:text-brand-gold transition-colors">
                      <h3 className="text-sm text-gray-200 font-medium line-clamp-1 mb-2 capitalize">{product.name}</h3>
                    </Link>
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <span className="text-brand-gold font-bold text-sm">₹ {product.price.toLocaleString("en-IN")}</span>
                    </div>
                    <button 
                      onClick={() => addToCart({ id: product.id, name: product.name, price: product.price, image: product.image })}
                      className="w-full mt-auto border border-brand-gold/50 text-brand-gold py-2 text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-brand-gold hover:text-brand-dark transition-colors"
                    >
                      Add To Cart <ShoppingCart className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-screen"><Loader2 className="w-8 h-8 text-brand-gold animate-spin" /></div>}>
      <ProductsContent />
    </Suspense>
  );
}
