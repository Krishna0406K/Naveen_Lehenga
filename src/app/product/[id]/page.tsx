"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Star, Heart, ChevronUp, ChevronDown, ShoppingBag, Loader2 } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function ProductDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState("Teal");
  const [selectedSize, setSelectedSize] = useState("Unstitched");
  const [productData, setProductData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProduct() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/media/product/${encodeURIComponent(id)}`, { cache: "no-store" });
        if (!res.ok) throw new Error("Product not found");
        const data = await res.json();
        
        // Transform the raw cloudinary product to our UI shape
        const rawName = data.product.public_id.split('/').pop().replace(/-/g, ' ').replace(/_/g, ' ');
        const folderName = data.product.folder || "Product";
        
        setProductData({
          id: data.product.public_id,
          name: rawName,
          category: folderName,
          price: 2999 + (Math.floor(Math.random() * 5) * 500), // Dummy dynamic price
          originalPrice: 4999 + (Math.floor(Math.random() * 5) * 500),
          image: data.product.secure_url,
          format: data.product.format,
          resource_type: data.product.resource_type,
        });
        
        // Set dynamic color based on category
        if (folderName.toLowerCase().includes("saree")) setSelectedColor("Teal");
        else if (folderName.toLowerCase().includes("lehenga")) setSelectedColor("Maroon");
        else setSelectedColor("Gold");

      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }
    
    if (id) fetchProduct();
  }, [id]);

  if (isLoading) return <div className="flex justify-center items-center h-screen"><Loader2 className="w-8 h-8 text-brand-gold animate-spin" /></div>;
  if (error || !productData) return <div className="flex justify-center items-center h-screen text-red-400 text-xl">{error || "Product not found"}</div>;

  const handleAddToCart = () => {
    addToCart({
      id: productData.id,
      name: productData.name,
      price: productData.price,
      image: productData.image,
      color: selectedColor,
      size: selectedSize
    }, quantity);
  };

  // We only have 1 image per product in this setup, so we duplicate it for the gallery preview
  const images = [
    productData.image,
    productData.image,
    productData.image,
    productData.image
  ];

  // Dynamic description based on category
  const getCategoryDesc = () => {
    const cat = productData.category.toLowerCase();
    if (cat.includes("saree")) return "Exude elegance with this stunning saree, featuring intricate zari embroidery and a rich, flowing drape. Perfect for weddings and festive occasions.";
    if (cat.includes("kurti")) return "A perfect blend of tradition and comfort, this elegant kurti is crafted for everyday wear or intimate gatherings.";
    if (cat.includes("lehenga")) return "Make a bold statement with this exquisite lehenga choli, designed with heavy embellishments for your special day.";
    if (cat.includes("suit")) return "Sophisticated and stylish, this tailored ethnic suit offers maximum comfort and unmatched elegance.";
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
          <div className="w-20 flex flex-col gap-2 relative">
            <button className="bg-brand-light border border-brand-gold/30 p-2 flex justify-center hover:bg-brand-gold/20"><ChevronUp className="w-4 h-4 text-brand-gold" /></button>
            <div className="flex-1 flex flex-col gap-2 overflow-hidden">
              {images.map((img, i) => (
                <div key={i} className={`relative w-full aspect-[3/4] cursor-pointer border-2 ${i === 0 ? 'border-brand-gold' : 'border-transparent'} hover:border-brand-gold/50`}>
                  {productData.resource_type === 'video' ? (
                    <video src={img} className="object-cover w-full h-full" muted />
                  ) : (
                    <Image src={img.replace("/upload/", "/upload/w_200,f_auto,q_auto/")} alt="thumb" fill className="object-cover" sizes="100px" />
                  )}
                </div>
              ))}
            </div>
            <button className="bg-brand-light border border-brand-gold/30 p-2 flex justify-center hover:bg-brand-gold/20"><ChevronDown className="w-4 h-4 text-brand-gold" /></button>
          </div>
          <div className="flex-1 relative aspect-[3/4] border border-brand-gold/20 bg-brand-light overflow-hidden group">
            {productData.resource_type === 'video' ? (
              <video src={productData.image} autoPlay muted loop playsInline className="object-cover w-full h-full" />
            ) : (
              <Image 
                src={productData.image.replace("/upload/", "/upload/w_800,f_auto,q_auto/")} 
                alt={productData.name} 
                fill 
                className="object-cover group-hover:scale-110 transition-transform duration-700" 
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

          <div className="mb-6">
            <span className="block text-xs font-bold uppercase tracking-wider mb-3 text-brand-gold">Color: {selectedColor}</span>
            <div className="flex gap-3">
              <div 
                onClick={() => setSelectedColor("Teal")}
                className={`w-8 h-8 rounded-full bg-[#053842] cursor-pointer flex items-center justify-center border-2 ${selectedColor === "Teal" ? "border-brand-gold ring-1 ring-brand-dark" : "border-brand-gold/30"}`}
              >
                {selectedColor === "Teal" && <span className="text-white text-xs">✓</span>}
              </div>
              <div 
                onClick={() => setSelectedColor("Maroon")}
                className={`w-8 h-8 rounded-full bg-red-900 cursor-pointer flex items-center justify-center border-2 ${selectedColor === "Maroon" ? "border-brand-gold ring-1 ring-brand-dark" : "border-brand-gold/30"}`}
              >
                 {selectedColor === "Maroon" && <span className="text-white text-xs">✓</span>}
              </div>
              <div 
                onClick={() => setSelectedColor("Gold")}
                className={`w-8 h-8 rounded-full bg-yellow-600 cursor-pointer flex items-center justify-center border-2 ${selectedColor === "Gold" ? "border-brand-gold ring-1 ring-brand-dark" : "border-brand-gold/30"}`}
              >
                 {selectedColor === "Gold" && <span className="text-white text-xs">✓</span>}
              </div>
            </div>
          </div>

          <div className="mb-8">
            <span className="block text-xs font-bold uppercase tracking-wider mb-3 text-brand-gold">Size (Blouse)</span>
            <div className="flex gap-3">
              <button 
                onClick={() => setSelectedSize("Unstitched")}
                className={`px-4 py-2 text-sm font-medium ${selectedSize === "Unstitched" ? "border border-brand-gold bg-brand-gold/10 text-brand-gold" : "border border-gray-600 text-gray-300 hover:border-brand-gold hover:text-brand-gold"}`}
              >
                Unstitched
              </button>
              <button 
                onClick={() => setSelectedSize("Custom Stitch")}
                className={`px-4 py-2 text-sm font-medium ${selectedSize === "Custom Stitch" ? "border border-brand-gold bg-brand-gold/10 text-brand-gold" : "border border-gray-600 text-gray-300 hover:border-brand-gold hover:text-brand-gold"}`}
              >
                Custom Stitch
              </button>
            </div>
          </div>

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
          <button onClick={handleAddToCart} className="w-full border border-brand-gold py-4 text-xs font-bold uppercase tracking-widest text-brand-gold hover:bg-brand-gold/10 mb-8 transition-colors">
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
            <li><span className="text-white font-medium">Fabric:</span> Premium Ethnic Fabric</li>
            <li><span className="text-white font-medium">Category:</span> {productData.category}</li>
            <li><span className="text-white font-medium">Occasion:</span> Wedding, Reception, Festival</li>
            <li><span className="text-white font-medium">Care:</span> Dry Clean Only</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
