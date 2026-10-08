"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { User, MapPin, Phone, Package, LogOut } from "lucide-react";

export default function ProfilePage() {
  const { user, logout, updateProfile } = useAuth();
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState("profile");
  const [isEditing, setIsEditing] = useState(false);
  const [userOrders, setUserOrders] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: ""
  });

  useEffect(() => {
    // If not logged in and we've finished hydrating (user is null), redirect.
    if (user === null) {
      const timer = setTimeout(() => {
        if (!localStorage.getItem("naveen_user")) {
          router.push("/login");
        }
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setFormData({
        name: user.name || "",
        phone: user.phone || "",
        address: user.address || ""
      });

      // Load orders
      const adminOrders = JSON.parse(localStorage.getItem("admin_orders") || "[]");
      // Match by customer name 
      // (in a real app this would be by user ID or email)
      const myOrders = adminOrders.filter((o: any) => o.customer === user.name);
      setUserOrders(myOrders);
    }
  }, [user, router]);

  if (!user) {
    return <div className="min-h-[60vh] flex justify-center items-center">Loading profile...</div>;
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(formData);
    setIsEditing(false);
  };

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Sidebar */}
        <div className="w-full md:w-1/3">
          <div className="bg-brand-light/30 border border-brand-gold/30 p-6 sticky top-24">
            <div className="flex items-center gap-4 border-b border-brand-gold/20 pb-6 mb-6">
              <div className="w-16 h-16 bg-brand-gold rounded-full flex items-center justify-center text-brand-dark text-2xl font-serif">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl font-serif text-brand-gold">{user.name}</h2>
                <p className="text-xs text-gray-400">+91 {user.phone}</p>
              </div>
            </div>
            
            <nav className="space-y-2">
              <button 
                onClick={() => setActiveTab("profile")}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm tracking-wider uppercase transition-colors ${activeTab === 'profile' ? 'bg-brand-gold/10 text-brand-gold border border-brand-gold/50' : 'text-gray-400 hover:text-white hover:bg-brand-light border border-transparent'}`}
              >
                <User className="w-4 h-4" /> My Profile
              </button>
              <button 
                onClick={() => setActiveTab("orders")}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm tracking-wider uppercase transition-colors ${activeTab === 'orders' ? 'bg-brand-gold/10 text-brand-gold border border-brand-gold/50' : 'text-gray-400 hover:text-white hover:bg-brand-light border border-transparent'}`}
              >
                <Package className="w-4 h-4" /> Order History
              </button>
              <button 
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-400/10 transition-colors text-sm tracking-wider uppercase mt-8 border border-transparent"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="w-full md:w-2/3">
          <div className="bg-brand-light/30 border border-brand-gold/30 p-8 min-h-[400px]">
            
            {activeTab === "profile" && (
              <>
                <div className="flex justify-between items-center mb-8 border-b border-brand-gold/20 pb-4">
                  <h2 className="text-2xl font-serif text-brand-gold uppercase tracking-widest">Personal Details</h2>
                  {!isEditing && (
                    <button 
                      onClick={() => setIsEditing(true)}
                      className="text-xs uppercase tracking-widest border border-brand-gold text-brand-gold px-4 py-2 hover:bg-brand-gold hover:text-brand-dark transition-colors"
                    >
                      Edit
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <form onSubmit={handleSave} className="space-y-6">
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-brand-gold-light mb-2">Full Name</label>
                      <input 
                        type="text" 
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="w-full bg-brand-dark border border-brand-gold/20 text-white px-4 py-3 outline-none focus:border-brand-gold transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-brand-gold-light mb-2">Phone Number</label>
                      <input 
                        type="tel" 
                        value={formData.phone}
                        onChange={(e) => setFormData({...formData, phone: e.target.value})}
                        className="w-full bg-brand-dark border border-brand-gold/20 text-white px-4 py-3 outline-none focus:border-brand-gold transition-colors"
                        placeholder="+91 "
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-brand-gold-light mb-2">Delivery Address</label>
                      <textarea 
                        value={formData.address}
                        onChange={(e) => setFormData({...formData, address: e.target.value})}
                        className="w-full bg-brand-dark border border-brand-gold/20 text-white px-4 py-3 outline-none focus:border-brand-gold transition-colors min-h-[100px]"
                        placeholder="House/Flat No, Street, City, State, PIN"
                      />
                    </div>
                    <div className="flex gap-4 pt-4">
                      <button 
                        type="submit"
                        className="bg-brand-gold text-brand-dark px-8 py-3 text-xs uppercase tracking-widest hover:bg-brand-gold-light transition-colors font-bold"
                      >
                        Save Changes
                      </button>
                      <button 
                        type="button"
                        onClick={() => {
                          setIsEditing(false);
                          setFormData({
                            name: user.name || "",
                            phone: user.phone || "",
                            address: user.address || ""
                          });
                        }}
                        className="border border-brand-gold text-brand-gold px-8 py-3 text-xs uppercase tracking-widest hover:bg-brand-light transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div>
                        <h4 className="text-xs text-gray-500 uppercase tracking-widest mb-1">Phone</h4>
                        <div className="flex items-center gap-2 text-white">
                          <Phone className="w-4 h-4 text-brand-gold" />
                          +91 {user.phone}
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-xs text-gray-500 uppercase tracking-widest mb-2">Default Delivery Address</h4>
                      <div className="flex items-start gap-3 bg-brand-dark p-4 border border-brand-gold/10">
                        <MapPin className="w-5 h-5 text-brand-gold shrink-0 mt-0.5" />
                        <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                          {user.address || <span className="text-gray-400 italic">No address saved yet. Add one to checkout faster.</span>}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === "orders" && (
              <>
                <div className="mb-8 border-b border-brand-gold/20 pb-4">
                  <h2 className="text-2xl font-serif text-brand-gold uppercase tracking-widest">Order History</h2>
                </div>

                {userOrders.length === 0 ? (
                  <div className="text-center py-12">
                    <Package className="w-12 h-12 text-brand-gold/30 mx-auto mb-4" />
                    <p className="text-gray-400 mb-6">You haven't placed any orders yet.</p>
                    <button 
                      onClick={() => router.push("/")}
                      className="border border-brand-gold text-brand-gold px-8 py-3 text-xs uppercase tracking-widest hover:bg-brand-gold hover:text-brand-dark transition-colors"
                    >
                      Start Shopping
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {userOrders.map((order: any, idx: number) => (
                      <div key={idx} className="bg-brand-dark border border-brand-gold/20 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                            <span className="text-brand-gold font-bold">{order.id}</span>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              order.status === 'Delivered' ? 'bg-green-500/20 text-green-400' :
                              order.status === 'Shipped' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-brand-gold/20 text-brand-gold'
                            }`}>
                              {order.status}
                            </span>
                          </div>
                          <p className="text-sm text-gray-300 line-clamp-1">{order.product}</p>
                          <p className="text-xs text-gray-500 mt-1">Placed on {order.date}</p>
                        </div>
                        <div className="text-left md:text-right w-full md:w-auto border-t border-brand-gold/10 md:border-0 pt-4 md:pt-0">
                          <div className="text-sm text-gray-400 uppercase tracking-widest mb-1">Total</div>
                          <div className="text-lg font-bold text-white">₹ {order.amount.toLocaleString("en-IN")}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
