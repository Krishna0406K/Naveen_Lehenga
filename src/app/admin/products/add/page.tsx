"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/context/AdminContext";
import { UploadCloud, X, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { compressAndConvertImage } from "@/lib/imageOptimizer";

export default function AddProduct() {
  const router = useRouter();
  const { addProduct } = useAdmin();
  
  const [step, setStep] = useState(1);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [imageStats, setImageStats] = useState<Record<string, { originalSize: number; compressedSize: number; savings: number; format: string }>>({});
  
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    price: "",
    mrp: "",
    description: "",
    // Category specific
    fabric: "",
    work: "",
  });

  const [images, setImages] = useState<string[]>([]);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const newFiles = Array.from(e.target.files);
    const remainingSlots = 4 - images.length;
    if (remainingSlots <= 0) {
      alert("You can only upload up to 4 images per product.");
      return;
    }
    const filesToAdd = newFiles.slice(0, remainingSlots);

    setIsUploading(true);
    setUploadStatus(`Uploading ${filesToAdd.length} image(s)...`);

    const uploadedUrls: string[] = [];
    const updatedStats = { ...imageStats };

    for (let i = 0; i < filesToAdd.length; i++) {
      const file = filesToAdd[i];
      try {
        setUploadStatus(`Uploading image ${i + 1} of ${filesToAdd.length}...`);

        // 1. Client-side perceptual compression and format conversion to WebP/AVIF
        const optimized = await compressAndConvertImage(file, 1920, 0.88);

        // 2. Upload to Cloudinary with eager AVIF/WebP transformations and automatic format negotiation
        setUploadStatus(`Uploading image ${i + 1} of ${filesToAdd.length}...`);
        const uploadForm = new FormData();
        uploadForm.append("file", optimized.file);
        uploadForm.append("category", formData.category || "sarees");

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: uploadForm
        });

        if (!res.ok) {
          throw new Error(`Upload failed with status: ${res.status}`);
        }

        const data = await res.json();
        const finalUrl = data.url || data.rawUrl;
        uploadedUrls.push(finalUrl);

        updatedStats[finalUrl] = {
          originalSize: optimized.originalSize,
          compressedSize: data.bytes || optimized.compressedSize,
          savings: optimized.compressionRatio,
          format: data.format || "webp"
        };
      } catch (err: any) {
        console.error("Cloudinary upload failed, using local preview fallback:", err);
        const fallbackUrl = URL.createObjectURL(file);
        uploadedUrls.push(fallbackUrl);
      }
    }

    setImages(prev => [...prev, ...uploadedUrls]);
    setImageStats(updatedStats);
    setIsUploading(false);
    setUploadStatus("");
    e.target.value = "";
  };

  const removeImage = (index: number) => {
    const urlToRemove = images[index];
    setImages(images.filter((_, i) => i !== index));
    if (urlToRemove && imageStats[urlToRemove]) {
      const copy = { ...imageStats };
      delete copy[urlToRemove];
      setImageStats(copy);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.price) return;
    
    const newProduct = {
      id: "p" + Date.now(),
      name: formData.name,
      category: formData.category || "Sarees",
      price: Number(formData.price),
      mrp: formData.mrp ? Number(formData.mrp) : undefined,
      description: formData.description || undefined,
      stock: 10, // Default stock since field is removed
      status: "Active",
      image: images[0] || "/hero.jpg",
      images: images.length > 0 ? images : [images[0] || "/hero.jpg"],
      fabric: formData.fabric || undefined,
    };
    
    addProduct(newProduct);
    setIsSuccess(true);
  };

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-10 h-10 text-green-500" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Product Published Successfully</h2>
        <p className="text-gray-500 mb-8">Your product is now live on the website.</p>
        <div className="flex gap-4">
          <button 
            onClick={() => {
              setStep(1);
              setFormData({ name: "", category: "", price: "", mrp: "", description: "", fabric: "", work: "" });
              setImages([]);
              setIsSuccess(false);
            }}
            className="px-6 py-2 border border-gray-200 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
          >
            Add Another
          </button>
          <Link 
            href="/admin/products"
            className="px-6 py-2 bg-brand-dark text-brand-gold rounded-lg font-medium hover:bg-black transition-colors"
          >
            Go to Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Add New Product</h1>
        <Link href="/admin/products" className="text-gray-500 hover:text-gray-900 font-medium text-sm">
          Cancel
        </Link>
      </div>

      <div className="flex gap-4 mb-8">
        <div className={`flex-1 h-2 rounded-full ${step >= 1 ? 'bg-brand-gold' : 'bg-gray-200'}`} />
        <div className={`flex-1 h-2 rounded-full ${step >= 2 ? 'bg-brand-gold' : 'bg-gray-200'}`} />
        <div className={`flex-1 h-2 rounded-full ${step >= 3 ? 'bg-brand-gold' : 'bg-gray-200'}`} />
      </div>

      {step === 1 && (
        <div className="bg-white p-8 rounded-xl border border-gray-100 shadow-sm animate-in fade-in slide-in-from-bottom-4">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Step 1: Choose Category</h2>
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Regular Collections</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { name: 'Sarees', icon: '🥻', desc: 'Silk & Georgette Drapes' },
                  { name: 'Suits', icon: '👔', desc: 'Salwar & Anarkali Sets' },
                  { name: 'Lehenga', icon: '💃', desc: 'Casual & Festive (Non-Bridal)' },
                  { name: 'Kurtis', icon: '👗', desc: 'Tunic & Kurti Tops' },
                  { name: 'Dupattas', icon: '🧣', desc: 'Stoles & Pure Silk Wraps' },
                  { name: 'Fulkaris', icon: '🌺', desc: 'Handcrafted Heritage' },
                ].map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setFormData({ ...formData, category: item.name })}
                    className={`p-5 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${
                      formData.category === item.name 
                        ? 'border-brand-gold bg-brand-gold/5 shadow-sm' 
                        : 'border-gray-100 hover:border-brand-gold/50 bg-white'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center text-2xl">
                      {item.icon}
                    </div>
                    <span className={`font-semibold text-sm text-center ${formData.category === item.name ? 'text-brand-dark' : 'text-gray-700'}`}>
                      {item.name}
                    </span>
                    <span className="text-[11px] text-gray-400 text-center font-normal">
                      {item.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <div className="flex items-center gap-2 mb-3">
                <span className="bg-brand-gold/10 text-brand-dark px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wider border border-brand-gold/30">
                  Wedding Couture
                </span>
                <span className="text-xs text-gray-400">Exclusive bridal & groom categories</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { name: 'Bride Lehenga', icon: '👰', desc: 'Bridal Zardozi Lehengas (excluded from regular Lehenga section)' },
                  { name: 'Groom Sherwani', icon: '👑', desc: 'Bespoke Groom Sherwanis, Achkans & Royal Sets' },
                ].map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setFormData({ ...formData, category: item.name })}
                    className={`p-5 rounded-xl border-2 flex items-center gap-4 transition-all text-left ${
                      formData.category === item.name 
                        ? 'border-brand-gold bg-brand-gold/10 shadow-sm ring-1 ring-brand-gold' 
                        : 'border-brand-gold/20 hover:border-brand-gold/60 bg-brand-light/30'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-full bg-white shadow-sm flex items-center justify-center text-2xl shrink-0">
                      {item.icon}
                    </div>
                    <div>
                      <span className={`font-bold text-sm block ${formData.category === item.name ? 'text-brand-dark' : 'text-gray-800'}`}>
                        {item.name}
                      </span>
                      <span className="text-xs text-gray-500 font-normal mt-0.5 block">
                        {item.desc}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-8 flex justify-end">
            <button 
              disabled={!formData.category}
              onClick={() => setStep(2)}
              className="bg-brand-dark text-brand-gold px-8 py-3 rounded-lg font-medium hover:bg-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="bg-white p-8 rounded-xl border border-gray-100 shadow-sm animate-in fade-in slide-in-from-right-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Step 2: Product Photos</h2>
              <p className="text-xs text-gray-500 mt-0.5">High-resolution luxury catalog photos</p>
            </div>
          </div>

          {isUploading && (
            <div className="flex items-center gap-3 p-4 mb-6 rounded-xl bg-brand-gold/10 border border-brand-gold/30 text-brand-dark animate-pulse">
              <Loader2 className="w-5 h-5 animate-spin text-brand-gold shrink-0" />
              <div className="text-sm font-medium">
                <span>{uploadStatus || "Uploading images..."}</span>
              </div>
            </div>
          )}
          
          <div className={`border-2 border-dashed ${isUploading ? 'border-brand-gold bg-brand-gold/5' : 'border-gray-300 hover:bg-gray-50'} rounded-xl p-10 flex flex-col items-center justify-center relative transition-colors`}>
            <input 
              type="file" 
              accept="image/*" 
              multiple 
              disabled={isUploading}
              onChange={handleImageChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            />
            <div className="w-16 h-16 bg-brand-gold/10 rounded-full flex items-center justify-center mb-4">
              <UploadCloud className="w-8 h-8 text-brand-gold" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Drag &amp; Drop Images Here</h3>
            <p className="text-sm text-gray-500 mb-2">or click to browse from your device</p>
            <div className="flex items-center gap-2 text-xs text-gray-500 font-medium bg-gray-100 border border-gray-200 px-3 py-1 rounded-full mb-4">
              <span>Up to 4 images</span>
            </div>
            <button 
              type="button" 
              disabled={isUploading}
              className="px-6 py-2 border border-brand-gold text-brand-gold rounded-lg font-medium pointer-events-none disabled:opacity-50"
            >
              {isUploading ? "Uploading..." : "Browse Files"}
            </button>
          </div>

          {images.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 text-sm">
                  Uploaded Photos ({images.length}/4)
                </h4>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-3">
                {images.map((img, i) => (
                  <div 
                    key={i} 
                    className="relative w-32 h-40 rounded-xl overflow-hidden shrink-0 group border border-gray-200 bg-gray-50 shadow-sm flex flex-col justify-between"
                  >
                    <img src={img} alt="Product Preview" className="w-full h-full object-cover" />
                    
                    <button 
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute top-1.5 right-1.5 w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow z-10"
                      title="Remove image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>

                    {i === 0 && (
                      <span className="absolute top-1.5 left-1.5 bg-brand-gold text-brand-dark text-[10px] font-bold px-2 py-0.5 rounded shadow z-10">
                        Primary
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex justify-between">
            <button 
              type="button"
              disabled={isUploading}
              onClick={() => setStep(1)}
              className="px-6 py-3 border border-gray-200 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Back
            </button>
            <button 
              type="button"
              disabled={isUploading}
              onClick={() => setStep(3)}
              className="bg-brand-dark text-brand-gold px-8 py-3 rounded-lg font-medium hover:bg-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing Images...</span>
                </>
              ) : (
                <span>Continue</span>
              )}
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <form onSubmit={handlePublish} className="bg-white p-8 rounded-xl border border-gray-100 shadow-sm animate-in fade-in slide-in-from-right-4">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Step 3: Details for {formData.category}</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="col-span-full">
              <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
              <input 
                required
                type="text" 
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                placeholder={`e.g. Designer Red ${formData.category.replace(/s$/, '')}`}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Offer Price (₹) *</label>
              <input 
                required
                type="number" 
                value={formData.price}
                onChange={e => setFormData({...formData, price: e.target.value})}
                placeholder="0"
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">MRP (₹)</label>
              <input 
                type="number" 
                value={formData.mrp}
                placeholder="0"
                onChange={e => setFormData({...formData, mrp: e.target.value})}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50"
              />
            </div>

            {/* Dynamic fields based on category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fabric Type</label>
              <input 
                type="text"
                value={formData.fabric}
                onChange={e => setFormData({...formData, fabric: e.target.value})}
                placeholder="Enter fabric (e.g. Silk, Georgette, Organza, Cotton)"
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50"
              />
            </div>

            {/* Blouse Option for Sarees, Lehenga, and Wedding Bride Lehenga */}
            {['Sarees', 'Lehenga', 'Bride Lehenga'].includes(formData.category) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Blouse Piece Option</label>
                <select className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50">
                  <option>Yes - Unstitched Blouse Piece Included</option>
                  <option>Yes - Custom Tailoring / Stitched Blouse Available</option>
                  <option>Without Blouse Piece</option>
                </select>
                <p className="text-[11px] text-gray-500 mt-1">Applies to {formData.category} ensembles</p>
              </div>
            )}
            
            {/* Standard Garment Sizes for Kurtis and Suits (No Blouse) */}
            {['Kurtis', 'Suits'].includes(formData.category) && (
              <div className="col-span-full">
                <label className="block text-sm font-medium text-gray-700 mb-2">Available Sizes ({formData.category} - No Blouse)</label>
                <div className="flex gap-2">
                  {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map(size => (
                    <label key={size} className="flex items-center justify-center w-12 h-12 border border-gray-200 rounded cursor-pointer hover:border-brand-gold has-[:checked]:bg-brand-gold/10 has-[:checked]:border-brand-gold has-[:checked]:text-brand-dark transition-colors font-medium text-sm text-gray-600">
                      <input type="checkbox" className="sr-only" />
                      {size}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Groom Sherwani Chest Sizes (No Blouse) */}
            {formData.category === 'Groom Sherwani' && (
              <div className="col-span-full">
                <label className="block text-sm font-medium text-gray-700 mb-2">Sherwani Chest Sizes (Inches - No Blouse)</label>
                <div className="flex gap-2 flex-wrap">
                  {['38', '40', '42', '44', '46', 'Custom Made'].map(size => (
                    <label key={size} className="flex items-center justify-center px-4 h-12 border border-gray-200 rounded cursor-pointer hover:border-brand-gold has-[:checked]:bg-brand-gold/10 has-[:checked]:border-brand-gold has-[:checked]:text-brand-dark transition-colors font-medium text-sm text-gray-600">
                      <input type="checkbox" className="sr-only" />
                      {size}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Traditional Drapes for Dupattas and Fulkaris (No Blouse) */}
            {['Dupattas', 'Fulkaris'].includes(formData.category) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Drape Dimensions</label>
                <select disabled className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none">
                  <option>Free Size (Standard 2.5 Meters Traditional Drape - No Blouse)</option>
                </select>
              </div>
            )}

            <div className="col-span-full">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea 
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50 resize-none text-sm"
                placeholder="Detailed description of the product, craftsmanship, styling tips..."
              />
            </div>
          </div>

          <div className="flex justify-between pt-6 border-t border-gray-100">
            <button 
              type="button"
              onClick={() => setStep(2)}
              className="px-6 py-3 border border-gray-200 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
            >
              Back
            </button>
            <div className="flex gap-4">
              <button 
                type="button"
                className="px-6 py-3 border border-brand-gold text-brand-dark rounded-lg font-medium hover:bg-brand-gold/10 transition-colors"
              >
                Save as Draft
              </button>
              <button 
                type="submit"
                disabled={isUploading}
                className="bg-brand-dark text-brand-gold px-8 py-3 rounded-lg font-medium hover:bg-black transition-colors shadow-lg shadow-black/10 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Uploading Images...</span>
                  </>
                ) : (
                  <span>Publish Product</span>
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
