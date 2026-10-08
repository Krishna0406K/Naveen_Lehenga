"use client";

import Link from "next/link";
import Image from "next/image";
import { Lock, CheckCircle2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useState, useEffect } from "react";

export default function CheckoutPage() {
  const { cartItems, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    lastName: "",
    address: "",
    apartment: "",
    city: "",
    state: "Delhi",
    pinCode: "",
    phone: "",
    payment: "UPI"
  });

  useEffect(() => {
    if (user) {
      const parts = user.name.split(" ");
      setFormData(prev => ({
        ...prev,
        email: user.email || "",
        firstName: parts[0] || "",
        lastName: parts.slice(1).join(" ") || "",
        phone: user.phone || "",
        address: user.address || "",
      }));
    }
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const shipping: number = cartTotal > 9999 || cartTotal === 0 ? 0 : 99;
  const total = cartTotal + shipping;

  const handlePlaceOrder = () => {
    if (cartItems.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    if (!formData.firstName || !formData.phone || !formData.address) {
      alert("Please fill in your name, phone, and address.");
      return;
    }

    // Prepare WhatsApp Message
    let message = "Hello Naveen Lehngas, I would like to place an order:\n\n";
    cartItems.forEach((item) => {
      message += `- ${item.name} (${item.quantity}x) - ₹${item.price * item.quantity}\n`;
      if (item.color || item.size) {
        message += `  Details: ${item.color || ''} ${item.size || ''}\n`;
      }
    });
    
    message += `\nSubtotal: ₹${cartTotal}\n`;
    message += `Shipping: ${shipping === 0 ? 'Free' : '₹' + shipping}\n`;
    message += `*Total: ₹${total}*\n`;
    message += `\n*Customer Details:*\n`;
    message += `Name: ${formData.firstName} ${formData.lastName}\n`;
    message += `Phone: ${formData.phone}\n`;
    message += `Address: ${formData.address}, ${formData.apartment}, ${formData.city}, ${formData.state} - ${formData.pinCode}\n`;
    message += `Payment: ${formData.payment}\n`;
    message += `\nPlease confirm my order and guide me with the payment/shipping steps.`;

    // Save to Admin Panel Mock Data
    const adminOrders = JSON.parse(localStorage.getItem("admin_orders") || "[]");
    const newOrderId = `#ORD-${1000 + Math.floor(Math.random() * 9000)}`;
    const newOrder = {
      id: newOrderId,
      customer: `${formData.firstName} ${formData.lastName}`,
      product: cartItems[0]?.name + (cartItems.length > 1 ? ` +${cartItems.length - 1} more` : ""),
      amount: total,
      status: "Pending",
      date: new Date().toLocaleDateString("en-GB", { day: '2-digit', month: 'short', year: 'numeric' })
    };
    localStorage.setItem("admin_orders", JSON.stringify([newOrder, ...adminOrders]));

    const adminCustomers = JSON.parse(localStorage.getItem("admin_customers") || "[]");
    const existingCustIndex = adminCustomers.findIndex((c: any) => c.phone === formData.phone);
    if (existingCustIndex >= 0) {
      adminCustomers[existingCustIndex].orders += 1;
      adminCustomers[existingCustIndex].spent += total;
      adminCustomers[existingCustIndex].lastOrder = newOrder.date;
      adminCustomers[existingCustIndex].address = formData.address;
    } else {
      adminCustomers.unshift({
        id: `C${100 + Math.floor(Math.random() * 900)}`,
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        orders: 1,
        spent: total,
        lastOrder: newOrder.date
      });
    }
    localStorage.setItem("admin_customers", JSON.stringify(adminCustomers));

    // Simulate API call to send WhatsApp message in background
    setIsProcessing(true);
    
    // Call the internal backend API silently
    fetch('/api/send-whatsapp', { 
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }) 
    }).catch(e => console.error(e));
    
    setTimeout(() => {
      setIsProcessing(false);
      setOrderPlaced(true);
      if (clearCart) clearCart();
    }, 2500);
  };

  return (
    <div className="container mx-auto px-4 md:px-8 py-8 min-h-[60vh] text-gray-200 relative">
      {isProcessing && (
        <div className="fixed inset-0 z-[100] bg-brand-darker/90 flex flex-col items-center justify-center backdrop-blur-sm transition-opacity duration-300">
          <div className="relative flex justify-center items-center mb-6">
            <div className="absolute animate-ping w-24 h-24 rounded-full border-2 border-brand-gold opacity-20"></div>
            <div className="absolute animate-spin w-32 h-32 rounded-full border-t-2 border-brand-gold border-b-2 border-transparent"></div>
            <div className="w-20 h-20 bg-brand-gold rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(212,175,55,0.4)]">
               <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--brand-dark)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-pulse">
                <path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" />
              </svg>
            </div>
          </div>
          <h2 className="text-2xl font-serif text-brand-gold tracking-widest uppercase animate-pulse">Processing Order...</h2>
          <p className="text-gray-400 mt-2 text-sm tracking-wider">Securely forwarding details to owner</p>
        </div>
      )}

      <div className="text-center mb-8 pb-8 border-b border-brand-gold/20 flex flex-col items-center">
        <Link href="/">
          <div className="text-brand-gold mb-1 flex justify-center">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" />
            </svg>
          </div>
          <h1 className="text-3xl font-serif tracking-widest text-brand-gold">NAVEEN LEHENGAS</h1>
        </Link>
      </div>

      <div className="flex flex-col-reverse lg:flex-row gap-12">
        <div className="w-full lg:w-3/5">
          {orderPlaced ? (
            <div className="border border-brand-gold/30 bg-brand-light p-10 text-center flex flex-col items-center justify-center min-h-[400px] animate-in fade-in zoom-in duration-700">
              <div className="w-20 h-20 bg-brand-gold rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(212,175,55,0.3)]">
                <CheckCircle2 className="w-12 h-12 text-brand-dark" />
              </div>
              <h2 className="text-3xl font-serif tracking-widest text-brand-gold mb-4 uppercase">Order Confirmed!</h2>
              <div className="bg-brand-dark border border-brand-gold/20 p-6 mb-8 max-w-md w-full text-left">
                <p className="text-gray-300 font-light mb-2 text-center text-sm border-b border-brand-gold/20 pb-4">
                  Thank you for shopping with Naveen Lehengas! 
                </p>
                <div className="pt-4 space-y-2 text-sm text-gray-400">
                  <p className="flex justify-between"><span className="text-gray-500">Order sent to:</span> <span className="text-white">+91 80057 19979</span></p>
                  <p className="flex justify-between"><span className="text-gray-500">Status:</span> <span className="text-brand-gold">Received by Admin</span></p>
                  <p className="text-xs text-brand-gold-light mt-4 text-center italic">
                    The owner has received your details directly. You will be contacted shortly for shipping updates.
                  </p>
                </div>
              </div>
              <Link href="/" className="bg-brand-gold text-brand-dark px-10 py-4 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold-light transition-colors">
                Continue Shopping
              </Link>
            </div>
          ) : (
            <>
              <section className="mb-10">
                <div className="flex justify-between items-end mb-4">
                  <h2 className="text-lg font-serif tracking-widest text-brand-gold">CONTACT INFORMATION</h2>
                  {!user && <span className="text-xs text-gray-400">Already have an account? <Link href="/login" className="text-brand-gold hover:text-white transition-colors">Log in</Link></span>}
                </div>
                <input 
                  type="email" 
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Email address" 
                  className="w-full border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none"
                />
              </section>

              <section className="mb-10">
                <h2 className="text-lg font-serif tracking-widest text-brand-gold mb-4">SHIPPING ADDRESS</h2>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <input type="text" name="firstName" value={formData.firstName} onChange={handleChange} placeholder="First name *" className="w-1/2 border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none" required />
                    <input type="text" name="lastName" value={formData.lastName} onChange={handleChange} placeholder="Last name" className="w-1/2 border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none" />
                  </div>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="Phone Number *" className="w-full border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none" required />
                  <input type="text" name="address" value={formData.address} onChange={handleChange} placeholder="Address *" className="w-full border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none" required />
                  <input type="text" name="apartment" value={formData.apartment} onChange={handleChange} placeholder="Apartment, suite, etc. (optional)" className="w-full border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none" />
                  <div className="flex gap-4">
                    <input type="text" name="city" value={formData.city} onChange={handleChange} placeholder="City" className="w-1/3 border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none" />
                    <select name="state" value={formData.state} onChange={handleChange} className="w-1/3 border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white rounded-none">
                      <option value="">Select State</option>
                      <option value="Andhra Pradesh">Andhra Pradesh</option>
                      <option value="Arunachal Pradesh">Arunachal Pradesh</option>
                      <option value="Assam">Assam</option>
                      <option value="Bihar">Bihar</option>
                      <option value="Chhattisgarh">Chhattisgarh</option>
                      <option value="Goa">Goa</option>
                      <option value="Gujarat">Gujarat</option>
                      <option value="Haryana">Haryana</option>
                      <option value="Himachal Pradesh">Himachal Pradesh</option>
                      <option value="Jharkhand">Jharkhand</option>
                      <option value="Karnataka">Karnataka</option>
                      <option value="Kerala">Kerala</option>
                      <option value="Madhya Pradesh">Madhya Pradesh</option>
                      <option value="Maharashtra">Maharashtra</option>
                      <option value="Manipur">Manipur</option>
                      <option value="Meghalaya">Meghalaya</option>
                      <option value="Mizoram">Mizoram</option>
                      <option value="Nagaland">Nagaland</option>
                      <option value="Odisha">Odisha</option>
                      <option value="Punjab">Punjab</option>
                      <option value="Rajasthan">Rajasthan</option>
                      <option value="Sikkim">Sikkim</option>
                      <option value="Tamil Nadu">Tamil Nadu</option>
                      <option value="Telangana">Telangana</option>
                      <option value="Tripura">Tripura</option>
                      <option value="Uttar Pradesh">Uttar Pradesh</option>
                      <option value="Uttarakhand">Uttarakhand</option>
                      <option value="West Bengal">West Bengal</option>
                      <option value="Andaman and Nicobar Islands">Andaman and Nicobar Islands</option>
                      <option value="Chandigarh">Chandigarh</option>
                      <option value="Dadra and Nagar Haveli and Daman and Diu">Dadra and Nagar Haveli and Daman and Diu</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Jammu and Kashmir">Jammu and Kashmir</option>
                      <option value="Ladakh">Ladakh</option>
                      <option value="Lakshadweep">Lakshadweep</option>
                      <option value="Puducherry">Puducherry</option>
                    </select>
                    <input type="text" name="pinCode" value={formData.pinCode} onChange={handleChange} placeholder="PIN code" className="w-1/3 border border-brand-gold/30 bg-brand-light px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none" />
                  </div>
                </div>
              </section>

              <section className="mb-10">
                <h2 className="text-lg font-serif tracking-widest text-brand-gold mb-1">PAYMENT</h2>
                <p className="text-xs text-gray-400 mb-4 flex items-center gap-1 font-light">
                  <Lock className="w-3 h-3 text-brand-gold" /> All transactions are secure and encrypted.
                </p>
                <div className="border border-brand-gold/30 bg-brand-light">
                  <div className="p-4 border-b border-brand-gold/30 flex items-center justify-between bg-brand-gold/5">
                    <label className="flex items-center gap-3 text-sm font-medium cursor-pointer w-full text-white">
                      <input type="radio" name="payment" value="UPI" checked={formData.payment === "UPI"} onChange={handleChange} className="w-4 h-4 accent-brand-gold" />
                      UPI (Google Pay, PhonePe, Paytm)
                    </label>
                  </div>
                  {formData.payment === "UPI" && (
                    <div className="p-4 space-y-4 text-sm text-gray-300 font-light border-b border-brand-gold/30">
                      You will be able to securely scan a QR code or enter your UPI ID after clicking "Place Order".
                    </div>
                  )}
                  <div className="p-4 flex items-center bg-brand-light hover:bg-brand-gold/5 transition-colors">
                    <label className="flex items-center gap-3 text-sm font-medium cursor-pointer w-full text-white">
                      <input type="radio" name="payment" value="COD" checked={formData.payment === "COD"} onChange={handleChange} className="w-4 h-4 accent-brand-gold" />
                      Cash on Delivery (COD)
                    </label>
                  </div>
                </div>
              </section>

              <div className="flex justify-between items-center pt-6 border-t border-brand-gold/20">
                <Link href="/cart" className="text-xs uppercase tracking-wider text-gray-400 hover:text-brand-gold transition-colors">
                  &lt; Return to cart
                </Link>
                <button 
                  onClick={handlePlaceOrder}
                  className="bg-brand-gold text-brand-dark px-10 py-4 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold-light transition-colors"
                >
                  Place Order
                </button>
              </div>
            </>
          )}
        </div>

        <div className="w-full lg:w-2/5 bg-brand-light border border-brand-gold/20 p-6 md:p-8 h-fit">
          <div className="mb-6 border-b border-brand-gold/20 pb-6 space-y-4">
            {cartItems.map((item) => (
              <div key={item.id} className="flex items-center gap-4">
                <div className="relative">
                  <div className="w-16 h-20 bg-brand-dark border border-brand-gold/20 overflow-hidden flex items-center justify-center">
                    <Image src={item.image} alt={item.name} width={64} height={80} className="object-cover" />
                  </div>
                  <span className="absolute -top-2 -right-2 bg-brand-gold text-brand-dark w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold">{item.quantity}</span>
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-serif text-white mb-1 line-clamp-1">{item.name}</h3>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider">{item.color} / {item.size}</p>
                </div>
                <div className="text-sm font-bold text-brand-gold">₹ {(item.price * item.quantity).toLocaleString("en-IN")}</div>
              </div>
            ))}
            {cartItems.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">Your cart is empty.</p>
            )}
          </div>

          <div className="space-y-3 mb-6 border-b border-brand-gold/20 pb-6 text-sm">
            <div className="flex justify-between text-gray-300">
              <span>Subtotal</span>
              <span className="font-medium text-white">Rs. {cartTotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-gray-300">
              <span>Shipping</span>
              <span className="font-medium text-white">{shipping === 0 ? "Free" : `Rs. ${shipping.toLocaleString("en-IN")}`}</span>
            </div>
          </div>

          <div className="flex justify-between items-center text-lg">
            <span className="font-serif tracking-widest text-white">Total</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider">INR</span>
              <span className="font-bold text-2xl text-brand-gold">Rs. {total.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
