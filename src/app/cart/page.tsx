"use client";

import Image from "next/image";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function CartPage() {
  const { cartItems, cartTotal, removeFromCart, updateQuantity } = useCart();

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 min-h-[60vh] text-gray-200">
      <div className="flex justify-between items-center border-b border-brand-gold/20 pb-4 mb-12">
        <h1 className="text-2xl font-serif text-brand-gold tracking-widest">SHOPPING CART</h1>
        <div className="text-[10px] uppercase tracking-wider text-gray-400">Home / Cart</div>
      </div>

      {cartItems.length > 0 ? (
        <div className="flex flex-col lg:flex-row gap-10">
          {/* Cart Items List */}
          <div className="w-full lg:w-2/3">
            <div className="hidden md:grid grid-cols-6 gap-4 pb-4 border-b border-brand-gold/30 text-[10px] uppercase font-bold text-brand-gold tracking-wider">
              <div className="col-span-3">PRODUCT</div>
              <div className="text-center">PRICE</div>
              <div className="text-center">QUANTITY</div>
              <div className="text-right">TOTAL</div>
            </div>

            {cartItems.map((item) => (
              <div key={item.id} className="grid grid-cols-1 md:grid-cols-6 gap-4 py-6 border-b border-brand-gold/20 items-center">
                {/* Product Info */}
                <div className="col-span-3 flex gap-4">
                  <div className="w-24 h-32 relative flex-shrink-0 bg-brand-light border border-brand-gold/20">
                    <Image src={item.image} alt={item.name} fill className="object-cover" />
                  </div>
                  <div className="flex flex-col justify-center">
                    <Link href={`/product/${item.id}`} className="font-serif text-white hover:text-brand-gold transition-colors mb-2 text-lg">
                      {item.name}
                    </Link>
                    {item.color && <p className="text-xs text-gray-400 mb-1">Color: {item.color}</p>}
                    {item.size && <p className="text-xs text-gray-400 mb-4">Size: {item.size}</p>}
                    <button 
                      onClick={() => removeFromCart(item.id)}
                      className="text-xs uppercase tracking-wider text-red-400 flex items-center gap-1 hover:text-red-300 w-fit transition-colors"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                </div>

                {/* Price (Mobile & Desktop) */}
                <div className="md:text-center text-white">
                  <span className="md:hidden text-gray-400 text-xs uppercase tracking-wider mr-2">Price:</span>
                  ₹ {item.price.toLocaleString("en-IN")}
                </div>

                {/* Quantity */}
                <div className="flex justify-start md:justify-center">
                  <div className="flex items-center border border-brand-gold/30 rounded w-fit bg-brand-light">
                    <button onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))} className="px-3 py-1 text-brand-gold hover:bg-brand-gold/10">-</button>
                    <span className="px-4 text-sm font-medium text-white">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="px-3 py-1 text-brand-gold hover:bg-brand-gold/10">+</button>
                  </div>
                </div>

                {/* Total */}
                <div className="md:text-right font-bold text-brand-gold">
                  <span className="md:hidden text-gray-400 text-xs font-normal uppercase tracking-wider mr-2">Total:</span>
                  ₹ {(item.price * item.quantity).toLocaleString("en-IN")}
                </div>
              </div>
            ))}

            <div className="flex justify-between items-center mt-8">
              <Link href="/products" className="text-xs uppercase tracking-wider text-white border-b border-white pb-1 hover:text-brand-gold hover:border-brand-gold transition-colors">
                CONTINUE SHOPPING
              </Link>
              <button className="text-xs uppercase tracking-wider border border-brand-gold/50 text-brand-gold px-6 py-3 hover:bg-brand-gold/10 transition-colors">
                UPDATE CART
              </button>
            </div>
          </div>

          {/* Order Summary */}
          <div className="w-full lg:w-1/3">
            <div className="bg-brand-light border border-brand-gold/20 p-8">
              <h2 className="text-lg font-serif text-brand-gold mb-6 border-b border-brand-gold/20 pb-4 tracking-widest">ORDER SUMMARY</h2>
              
              <div className="flex justify-between mb-4 text-sm text-gray-200">
                <span>Subtotal</span>
                <span className="font-bold text-white">₹ {cartTotal.toLocaleString("en-IN")}</span>
              </div>
              
              <div className="mb-6 border-b border-brand-gold/20 pb-6">
                <p className="text-xs text-gray-400 mb-4 font-light leading-relaxed">Shipping & taxes calculated at checkout. Free shipping on orders above ₹9,999.</p>
                <label className="flex items-start gap-2 text-xs text-gray-300 cursor-pointer hover:text-brand-gold transition-colors">
                  <input type="checkbox" className="mt-0.5 accent-brand-gold border-gray-600 bg-brand-dark" />
                  I agree with the terms and conditions
                </label>
              </div>

              <div className="flex justify-between mb-8 text-xl font-bold text-white">
                <span className="font-serif tracking-widest">Total</span>
                <span className="text-brand-gold">₹ {cartTotal.toLocaleString("en-IN")}</span>
              </div>

              <Link 
                href="/checkout" 
                className="block text-center w-full bg-brand-gold text-brand-dark py-4 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold-light transition-colors"
              >
                CHECKOUT
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-20">
          <p className="text-gray-400 mb-6 font-light">Your cart is currently empty.</p>
          <Link href="/products" className="bg-brand-gold text-brand-dark px-8 py-3 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold-light transition-colors">
            RETURN TO SHOP
          </Link>
        </div>
      )}
    </div>
  );
}
