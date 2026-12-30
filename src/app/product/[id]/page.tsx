"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, Suspense } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { Star, Heart, ChevronUp, ChevronDown, ShoppingBag, Loader2 } from "lucide-react";
import { useCart } from "@/context/CartContext";

// Helper to determine category specifics: blouse option vs clothing/garment sizes
function getCategoryInfo(rawCategory: string, rawName: string = "") {
  const combined = `${rawCategory || ""} ${rawName || ""}`.toLowerCase();
  
  if (combined.includes("groom") || combined.includes("sherwani")) {
    return {
      name: "Groom Sherwani",
      hasBlouse: false,
      sizeType: "sherwani",
      label: "Sherwani Chest Size (Inches)",
      badge: "Royal Groom Fit",
      defaultSize: "40",
      sizes: ["38", "40", "42", "44", "Custom Fit"]
    };
  }
  if (combined.includes("kurti")) {
    return {
      name: "Kurtis",
      hasBlouse: false,
      sizeType: "apparel",
      label: "Kurti Size",
      badge: "Ready-to-Wear Standard Fit",
      defaultSize: "M",
      sizes: ["S", "M", "L", "XL", "XXL"]
    };
  }
  if (combined.includes("suit")) {
    return {
      name: "Suits",
      hasBlouse: false,
      sizeType: "suit",
      label: "Suit Material & Fit",
      badge: "Salwar & Anarkali Sets",
      defaultSize: "Unstitched Material",
      sizes: ["Unstitched Material", "Semi-Stitched", "Custom Tailored"]
    };
  }
  if (combined.includes("fulkari")) {
    return {
      name: "Fulkaris",
      hasBlouse: false,
      sizeType: "drape",
      label: "Heritage Drape Size",
      badge: "Handcrafted Heritage",
      defaultSize: "Free Size (2.5m)",
      sizes: ["Free Size (2.5m)"]
    };
  }
  if (combined.includes("dupatta")) {
    return {
      name: "Dupattas",
      hasBlouse: false,
      sizeType: "drape",
      label: "Drape Dimensions",
      badge: "Pure Silk Wrap",
      defaultSize: "Free Size (2.5m)",
      sizes: ["Free Size (2.5m)"]
    };
  }
  if (combined.includes("bride") || combined.includes("bridal") || combined.includes("wedding lehenga")) {
    return {
      name: "Bride Lehenga",
      hasBlouse: true,
      sizeType: "blouse",
      label: "Blouse Option",
      badge: "Bridal choli piece included",
      defaultSize: "Unstitched Blouse",
      sizes: ["Unstitched Blouse", "Custom Stitched Blouse"]
    };
  }
  if (combined.includes("lehenga")) {
    return {
      name: "Lehenga",
      hasBlouse: true,
      sizeType: "blouse",
      label: "Blouse Option",
      badge: "Matching choli piece included",
      defaultSize: "Unstitched Blouse",
      sizes: ["Unstitched Blouse", "Custom Stitched Blouse"]
    };
  }
  // Default: Sarees
  return {
    name: "Sarees",
    hasBlouse: true,
    sizeType: "blouse",
    label: "Blouse Option",
    badge: "0.8m running blouse fabric included",
    defaultSize: "Unstitched Blouse",
    sizes: ["Unstitched Blouse", "Custom Stitched Blouse"]
  };
}

function ProductDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const categoryParam = searchParams.get("category");
  
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("Unstitched Blouse");
  const [productData, setProductData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  useEffect(() => {
    async function fetchProduct() {
      setIsLoading(true);
      try {
        const queryStr = categoryParam ? `?category=${encodeURIComponent(categoryParam)}` : "";
        const res = await fetch(`/api/media/product/${encodeURIComponent(id)}${queryStr}`, { cache: "no-store" });
        if (!res.ok) throw new Error("Product not found");
        const data = await res.json();
        
        // Transform the raw product to our UI shape
        const rawName = data.product.title || data.product.name || data.product.public_id.split('/').pop().replace(/-/g, ' ').replace(/_/g, ' ');
        const folderName = data.product.category || categoryParam || data.product.folder || "Sarees";
        const catInfo = getCategoryInfo(folderName, rawName);
        
        // Collect only the actual uploaded images without duplicates
        const rawImages: string[] = [];
        if (Array.isArray(data.product.images) && data.product.images.length > 0) {
          data.product.images.forEach((im: any) => {
            const url = typeof im === 'string' ? im : (im?.url || im?.secure_url);
            if (url) rawImages.push(url);
          });
        }
        if (data.product.secure_url) rawImages.push(data.product.secure_url);
        if (data.product.image) rawImages.push(data.product.image);
        
        const uniqueImages = Array.from(new Set(rawImages));

        setProductData({
          id: data.product.id || data.product.public_id,
          name: rawName,
          category: data.product.category || catInfo.name,
          catInfo,
          price: data.product.price !== undefined ? Number(data.product.price) : 2999 + (Math.floor(Math.random() * 5) * 500),
          originalPrice: data.product.mrp !== undefined ? Number(data.product.mrp) : 4999 + (Math.floor(Math.random() * 5) * 500),
          image: uniqueImages[0] || data.product.secure_url || "/hero.jpg",
          images: uniqueImages,
          format: data.product.format,
          resource_type: data.product.resource_type,
          fabric: data.product.fabric || data.product.context?.custom?.fabric || undefined,
          description: data.product.description,
        });

        setSelectedSize(catInfo.defaultSize);
        setSelectedImageIndex(0);

      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }
    
    if (id) fetchProduct();
  }, [id, categoryParam]);

  if (isLoading) return <div className="flex justify-center items-center h-screen"><Loader2 className="w-8 h-8 text-brand-gold animate-spin" /></div>;
  if (error || !productData) return <div className="flex justify-center items-center h-screen text-red-400 text-xl">{error || "Product not found"}</div>;

  const { catInfo } = productData;

  const handleAddToCart = () => {
    addToCart({
      id: productData.id,
      name: productData.name,
      price: productData.price,
      image: productData.image,
      size: selectedSize
    }, quantity);
  };

  const handleBuyNow = () => {
    // Clear any previous active order session so checkout starts fresh with contact form
    try {
      sessionStorage.removeItem("naveen_active_order");
      localStorage.removeItem("naveen_active_order");
      sessionStorage.removeItem("naveen_dismissed_order");
    } catch (e) {}

    addToCart({
      id: productData.id,
      name: productData.name,
      price: productData.price,
      image: productData.image,
      size: selectedSize
    }, quantity);

    router.push("/checkout");
  };

  // Show only the actual number of unique images uploaded for this product - no duplicate copies
  const images: string[] = (
    Array.isArray(productData.images) && productData.images.length > 0
      ? productData.images
      : (productData.image ? [productData.image] : [])
  ).filter(Boolean).filter((val: string, idx: number, arr: string[]) => arr.indexOf(val) === idx);

  const activeImage = images[selectedImageIndex] || images[0] || productData.image;

  // Dynamic description based on category
  const getCategoryDesc = () => {
    const cat = productData.category.toLowerCase();
    if (cat.includes("saree")) return "Exude elegance with this stunning saree, featuring intricate zari embroidery and a rich, flowing drape. Matching unstitched blouse piece is included.";
    if (cat.includes("bride") || cat.includes("bridal")) return "An exquisite royal bridal lehenga ensemble featuring intricate heritage hand-embroidery, rich flair, coordinating dupatta, and matching blouse choli fabric.";
    if (cat.includes("lehenga")) return "Make a bold statement with this exquisite lehenga choli, designed with heavy embellishments and coordinating blouse fabric for special celebrations.";
    if (cat.includes("kurti")) return "A perfect blend of tradition and comfort, this elegant kurti is tailored for everyday wear and intimate gatherings.";
    if (cat.includes("suit")) return "Sophisticated and stylish, this tailored ethnic suit set offers maximum comfort and unmatched elegance. Includes kurta fabric, salwar/pants, and dupatta.";
    if (cat.includes("sherwani") || cat.includes("groom")) return "Regal groom sherwani crafted in luxurious royal fabric with hand-embroidered detailing, tailored for weddings and royal celebrations.";
    if (cat.includes("fulkari")) return "Authentic handcrafted heritage Fulkari embroidered with vibrant silk threads celebrating Punjab's timeless artisanal craft.";
    if (cat.includes("dupatta")) return "Elegantly finished pure silk dupatta designed to accentuate ethnic ensembles with grace and poise.";
    return "Experience the rich heritage of authentic ethnic wear crafted to perfection.";
  };

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 text-gray-200">
      {/* Breadcrumb */}
      <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-8 pb-4 border-b border-brand-gold/20">
        Home / {productData.category} / <span className="capitalize">{productData.name}</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-10 xl:gap-16">
        {/* Left Gallery */}
        <div className="w-full lg:w-1/2 flex gap-4">
          {images.length > 1 && (
            <div className="w-20 flex flex-col gap-2 relative shrink-0">
              <button 
                type="button"
                onClick={() => setSelectedImageIndex(prev => (prev > 0 ? prev - 1 : images.length - 1))}
                className="bg-brand-light border border-brand-gold/30 p-2 flex justify-center hover:bg-brand-gold/20 transition-colors"
                title="Previous image"
              >
                <ChevronUp className="w-4 h-4 text-brand-gold" />
              </button>
              <div className="flex-1 flex flex-col gap-2 overflow-y-auto max-h-[500px] scrollbar-none">
                {images.map((img, i) => (
                  <div 
                    key={i} 
                    onClick={() => setSelectedImageIndex(i)}
                    className={`relative w-full aspect-[3/4] cursor-pointer border-2 transition-all rounded-sm overflow-hidden ${
                      selectedImageIndex === i ? 'border-brand-gold ring-1 ring-brand-gold' : 'border-transparent opacity-70 hover:opacity-100 hover:border-brand-gold/50'
                    }`}
                  >
                    {productData.resource_type === 'video' ? (
                      <video src={img} className="object-cover w-full h-full" muted />
                    ) : (
                      <Image 
                        src={img.replace("/upload/", "/upload/w_200,f_auto,q_auto/")} 
                        alt={`${productData.name} thumbnail ${i + 1}`} 
                        fill 
                        className="object-cover" 
                        sizes="100px" 
                      />
                    )}
                  </div>
                ))}
              </div>
              <button 
                type="button"
                onClick={() => setSelectedImageIndex(prev => (prev < images.length - 1 ? prev + 1 : 0))}
                className="bg-brand-light border border-brand-gold/30 p-2 flex justify-center hover:bg-brand-gold/20 transition-colors"
                title="Next image"
              >
                <ChevronDown className="w-4 h-4 text-brand-gold" />
              </button>
            </div>
          )}

          {images.length === 1 && (
            <div className="w-20 flex flex-col gap-2 relative shrink-0">
              <div className="relative w-full aspect-[3/4] border-2 border-brand-gold rounded-sm overflow-hidden">
                {productData.resource_type === 'video' ? (
                  <video src={images[0]} className="object-cover w-full h-full" muted />
                ) : (
                  <Image 
                    src={images[0].replace("/upload/", "/upload/w_200,f_auto,q_auto/")} 
                    alt={`${productData.name} single thumbnail`} 
                    fill 
                    className="object-cover" 
                    sizes="100px" 
                  />
                )}
              </div>
            </div>
          )}

          <div className="flex-1 relative aspect-[3/4] border border-brand-gold/20 bg-brand-light overflow-hidden group rounded-lg">
            {productData.resource_type === 'video' ? (
              <video src={activeImage} autoPlay muted loop playsInline className="object-cover w-full h-full" />
            ) : (
              <Image 
                src={activeImage.replace("/upload/", "/upload/w_800,f_auto,q_auto/")} 
                alt={productData.name} 
                fill 
                className="object-cover group-hover:scale-105 transition-transform duration-700" 
                sizes="(max-width: 768px) 100vw, 50vw"
                priority
              />
            )}
          </div>
        </div>

        {/* Right Info */}
        <div className="w-full lg:w-1/2">
          <h1 className="text-3xl lg:text-4xl font-serif text-white mb-2 capitalize">{productData.name}</h1>
          <div className="flex items-center gap-2 mb-6">
            <div className="flex items-center text-brand-gold">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-brand-gold text-brand-gold" />
              ))}
            </div>
            <span className="text-xs text-gray-400">(12 Reviews)</span>
          </div>

          <div className="text-2xl font-bold text-brand-gold mb-6">₹ {productData.price.toLocaleString("en-IN")} <span className="text-sm font-normal text-gray-400 line-through ml-2">₹ {productData.originalPrice.toLocaleString("en-IN")}</span></div>
          
          <p className="text-sm text-gray-300 mb-8 font-light leading-relaxed">
            {getCategoryDesc()}
          </p>

          {/* Sizing / Blouse Selection Logic */}
          {catInfo.hasBlouse && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <span className="block text-xs font-bold uppercase tracking-wider text-brand-gold">{catInfo.label}</span>
                <span className="text-[11px] text-gray-400">{catInfo.badge}</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {catInfo.sizes.map((sz: string) => (
                  <button 
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-4 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${selectedSize === sz ? "border border-brand-gold bg-brand-gold/15 text-brand-gold shadow-sm" : "border border-gray-600 text-gray-300 hover:border-brand-gold hover:text-brand-gold"}`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!catInfo.hasBlouse && catInfo.sizeType === "apparel" && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <span className="block text-xs font-bold uppercase tracking-wider text-brand-gold">{catInfo.label}</span>
                <span className="text-[11px] text-gray-400">{catInfo.badge}</span>
              </div>
              <div className="flex gap-2.5">
                {catInfo.sizes.map((sz: string) => (
                  <button 
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`w-11 h-11 flex items-center justify-center text-xs font-bold uppercase tracking-wider rounded transition-colors ${selectedSize === sz ? "border-2 border-brand-gold bg-brand-gold text-brand-dark shadow-sm" : "border border-gray-600 text-gray-300 hover:border-brand-gold hover:text-brand-gold"}`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!catInfo.hasBlouse && catInfo.sizeType === "suit" && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <span className="block text-xs font-bold uppercase tracking-wider text-brand-gold">{catInfo.label}</span>
                <span className="text-[11px] text-gray-400">{catInfo.badge}</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {catInfo.sizes.map((sz: string) => (
                  <button 
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-4 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${selectedSize === sz ? "border border-brand-gold bg-brand-gold/15 text-brand-gold shadow-sm" : "border border-gray-600 text-gray-300 hover:border-brand-gold hover:text-brand-gold"}`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!catInfo.hasBlouse && catInfo.sizeType === "sherwani" && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <span className="block text-xs font-bold uppercase tracking-wider text-brand-gold">{catInfo.label}</span>
                <span className="text-[11px] text-gray-400">{catInfo.badge}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {catInfo.sizes.map((sz: string) => (
                  <button 
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded transition-colors ${selectedSize === sz ? "border border-brand-gold bg-brand-gold text-brand-dark shadow-sm" : "border border-gray-600 text-gray-300 hover:border-brand-gold hover:text-brand-gold"}`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!catInfo.hasBlouse && catInfo.sizeType === "drape" && (
            <div className="mb-8">
              <span className="block text-xs font-bold uppercase tracking-wider mb-2 text-brand-gold">{catInfo.label}</span>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded bg-brand-light/60 border border-brand-gold/30 text-xs text-gray-300">
                <span className="w-2 h-2 rounded-full bg-brand-gold" />
                <span>Free Size — Traditional Handcrafted 2.5m Drape (No Blouse Required)</span>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="flex items-center border border-brand-gold/30 rounded w-fit">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-4 py-3 text-brand-gold hover:bg-brand-gold/10 transition-colors">-</button>
              <span className="px-4 text-sm font-medium text-white">{quantity}</span>
              <button onClick={() => setQuantity(quantity + 1)} className="px-4 py-3 text-brand-gold hover:bg-brand-gold/10 transition-colors">+</button>
            </div>
            <button 
              onClick={handleAddToCart}
              className="flex-1 bg-brand-gold text-brand-dark font-bold text-xs uppercase tracking-widest hover:bg-brand-gold-light transition-colors flex items-center justify-center gap-2 py-3 sm:py-0"
            >
              <ShoppingBag className="w-4 h-4" /> Add To Cart
            </button>
          </div>
          <button 
            onClick={handleBuyNow} 
            className="w-full border-2 border-brand-gold py-4 text-xs font-bold uppercase tracking-widest text-brand-gold hover:bg-brand-gold hover:text-brand-dark mb-8 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm hover:shadow-brand-gold/10"
          >
            Buy It Now
          </button>

          <div className="flex gap-6 mb-8 pb-8 border-b border-brand-gold/20">
            <button className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-400 hover:text-brand-gold transition-colors">
              <Heart className="w-4 h-4" /> Add to Wishlist
            </button>
          </div>

          <div className="space-y-3 text-xs tracking-wider text-gray-400">
            <p><span className="text-white font-medium">SKU:</span> {productData.id}</p>
            <p><span className="text-white font-medium">Category:</span> {productData.category}</p>
            <p><span className="text-white font-medium">Tags:</span> Exclusive, Ethnic, Naveen Lehengas</p>
          </div>
        </div>
      </div>
      
      {/* Description Tab Area */}
      <div className="mt-20">
        <div className="flex justify-center border-b border-brand-gold/20 mb-8">
          <button className="border-b-2 border-brand-gold pb-3 px-6 text-sm font-bold text-brand-gold uppercase tracking-widest">Description</button>
          <button className="pb-3 px-6 text-sm font-medium text-gray-500 uppercase tracking-widest hover:text-gray-300">Specifications</button>
        </div>
        
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl font-serif text-white mb-6 capitalize">{productData.name} Details</h2>
          <p className="text-sm text-gray-300 mb-6 font-light leading-relaxed">
            {getCategoryDesc()}
          </p>
          <ul className="text-sm text-gray-300 font-light leading-relaxed max-w-2xl mx-auto text-left list-disc pl-5 space-y-2">
            <li><span className="text-white font-medium">Fabric:</span> {productData.fabric || "Premium Ethnic Fabric"}</li>
            <li><span className="text-white font-medium">Category:</span> {productData.category}</li>
            {catInfo.hasBlouse && (
              <li><span className="text-white font-medium">Blouse Piece:</span> Included (Unstitched / Custom Stitching Available)</li>
            )}
            {!catInfo.hasBlouse && catInfo.sizeType === "sherwani" && (
              <li><span className="text-white font-medium">Includes:</span> Royal Sherwani, Churidar & Stole</li>
            )}
            {!catInfo.hasBlouse && catInfo.sizeType === "suit" && (
              <li><span className="text-white font-medium">Includes:</span> Kurta Fabric, Salwar/Pants & Dupatta (No Blouse)</li>
            )}
            {!catInfo.hasBlouse && catInfo.sizeType === "apparel" && (
              <li><span className="text-white font-medium">Style:</span> Ready to wear designer Kurti</li>
            )}
            <li><span className="text-white font-medium">Occasion:</span> Wedding, Reception, Festival</li>
            <li><span className="text-white font-medium">Care:</span> Dry Clean Only</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-screen"><Loader2 className="w-8 h-8 text-brand-gold animate-spin" /></div>}>
      <ProductDetailContent />
    </Suspense>
  );
}
