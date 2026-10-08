"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/context/AdminContext";
import { UploadCloud, X, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function AddProduct() {
  const router = useRouter();
  const { addProduct } = useAdmin();
  
  const [step, setStep] = useState(1);
  const [isSuccess, setIsSuccess] = useState(false);
  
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

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const remainingSlots = 4 - images.length;
      if (remainingSlots <= 0) {
        alert("You can only upload up to 4 images per product.");
        return;
      }
      const filesToAdd = newFiles.slice(0, remainingSlots);
      const newUrls = filesToAdd.map(f => URL.createObjectURL(f));
      
      setImages([...images, ...newUrls]);
    }
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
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
      stock: 10, // Default stock since field is removed
      status: "In Stock",
      image: images[0] || "/hero.jpg",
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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {['Sarees', 'Suits', 'Lehenga', 'Kurtis', 'Dupattas', 'Fulkaris', 'Sherwani'].map((cat) => (
              <button
                key={cat}
                onClick={() => setFormData({ ...formData, category: cat })}
                className={`p-6 rounded-xl border-2 flex flex-col items-center justify-center gap-3 transition-all ${
                  formData.category === cat 
                    ? 'border-brand-gold bg-brand-gold/5' 
                    : 'border-gray-100 hover:border-brand-gold/50 bg-white'
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center text-xl">
                  {cat === 'Sarees' ? '🥻' : 
                   cat === 'Suits' ? '👔' : 
                   cat === 'Lehenga' ? '💃' : 
                   cat === 'Kurtis' ? '👗' :
                   cat === 'Dupattas' ? '🧣' :
                   cat === 'Fulkaris' ? '🌺' :
                   cat === 'Sherwani' ? '🧥' :
                   '📦'}
                </div>
                <span className={`font-medium text-sm text-center ${formData.category === cat ? 'text-brand-dark' : 'text-gray-600'}`}>
                  {cat}
                </span>
              </button>
            ))}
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
          <h2 className="text-xl font-bold text-gray-900 mb-6">Step 2: Product Photos</h2>
          
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 flex flex-col items-center justify-center relative hover:bg-gray-50 transition-colors">
            <input 
              type="file" 
              accept="image/*" 
              multiple 
              onChange={handleImageChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="w-16 h-16 bg-brand-gold/10 rounded-full flex items-center justify-center mb-4">
              <UploadCloud className="w-8 h-8 text-brand-gold" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Drag & Drop Images Here</h3>
            <p className="text-sm text-gray-500 mb-1">or click to browse from your computer</p>
            <p className="text-xs text-brand-gold font-medium mb-4">(Maximum 4 images per product)</p>
            <button className="px-6 py-2 border border-brand-gold text-brand-gold rounded-lg font-medium pointer-events-none">
              Browse Files
            </button>
            <p className="text-xs text-gray-400 mt-6 mt-4 italic">Note: Images will be securely stored in the production version.</p>
          </div>

          {images.length > 0 && (
            <div className="mt-6">
              <h4 className="font-medium text-gray-900 mb-3">Preview</h4>
              <div className="flex gap-4 overflow-x-auto pb-2">
                {images.map((img, i) => (
                  <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden shrink-0 group border border-gray-200">
                    <img src={img} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                      onClick={() => removeImage(i)}
                      className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    {i === 0 && (
                      <span className="absolute bottom-0 left-0 right-0 bg-brand-dark/80 text-brand-gold text-[10px] text-center py-1">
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
              onClick={() => setStep(1)}
              className="px-6 py-3 border border-gray-200 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
            >
              Back
            </button>
            <button 
              onClick={() => setStep(3)}
              className="bg-brand-dark text-brand-gold px-8 py-3 rounded-lg font-medium hover:bg-black transition-colors"
            >
              Continue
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Price (₹) *</label>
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
              <select className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50">
                <option>Silk</option>
                <option>Cotton</option>
                <option>Georgette</option>
                <option>Banarasi</option>
                <option>Chiffon</option>
              </select>
            </div>

            {formData.category === 'Sarees' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Blouse Included</label>
                <select className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50">
                  <option>Yes - Unstitched</option>
                  <option>Yes - Stitched</option>
                  <option>No</option>
                </select>
              </div>
            )}
            
            {formData.category !== 'Sarees' && (
              <div className="col-span-full">
                <label className="block text-sm font-medium text-gray-700 mb-2">Available Sizes</label>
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

            <div className="col-span-full">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea 
                rows={4}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50 resize-none"
                placeholder="Detailed description of the product..."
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
                className="bg-brand-dark text-brand-gold px-8 py-3 rounded-lg font-medium hover:bg-black transition-colors shadow-lg shadow-black/10"
              >
                Publish Product
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
