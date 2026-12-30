"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { 
  User, 
  MapPin, 
  Phone, 
  Package, 
  LogOut, 
  RefreshCw, 
  Truck, 
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShoppingBag
} from "lucide-react";
import { adminApi } from "@/lib/api";

function normalizeOrderItems(rawItems: any[], fallbackProductStr?: string, fallbackAmount?: number) {
  let items = Array.isArray(rawItems) ? [...rawItems] : [];

  if (items.length === 0 && fallbackProductStr) {
    const rawTokens = fallbackProductStr.split(/\s*\+\s*/);
    const mainToken = rawTokens[0]?.replace(/\s*\+\d+\s*more/i, '').trim();
    if (mainToken && mainToken !== 'Ordered Item') {
      items.push({
        id: mainToken,
        productId: mainToken,
        title: mainToken,
        name: mainToken,
        price: fallbackAmount || 0,
        quantity: 1,
        image: `https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_500/${mainToken}.jpg`
      });
    }
  }

  return items.map((it: any) => {
    const productId = String(it.productId || it.product_id || it.id || '').trim().replace(/^#/, '');
    const rawName = String(it.name || it.title || productId || 'Designer Dress').trim();
    
    const isPublicId = /^[a-z0-9_-]{12,}$/i.test(rawName);
    const cleanName = isPublicId 
      ? `Royal Heritage Collection (${rawName.slice(0, 10)}...)` 
      : rawName;

    let image = it.image || it.image_url || it.imageUrl || '';
    if (!image && productId && !productId.includes(' ')) {
      image = `https://res.cloudinary.com/dsqjawcbo/image/upload/f_auto,q_auto,w_500/${productId}.jpg`;
    }

    return {
      id: productId || rawName,
      productId: productId || rawName,
      name: cleanName,
      rawName: rawName,
      price: Number(it.price) || 0,
      quantity: Number(it.quantity) || 1,
      image,
      size: it.size || '',
      blouseOption: it.blouseOption || it.blouse_option || '',
      category: it.category || ''
    };
  });
}

export default function ProfilePage() {
  const { user, logout, updateProfile } = useAuth();
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState("profile");
  const [isEditing, setIsEditing] = useState(false);
  const [userOrders, setUserOrders] = useState<any[]>([]);
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});
  const [isSyncingOrders, setIsSyncingOrders] = useState(false);

  const toggleOrderExpand = (orderId: string) => {
    setExpandedOrders(prev => ({
      ...prev,
      [orderId]: !prev[orderId]
    }));
  };

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: ""
  });

  const loadOrdersFromStorage = useCallback(() => {
    if (!user) return;
    try {
      const userOrdersLocal = JSON.parse(localStorage.getItem("user_orders") || "[]");
      const adminOrders = JSON.parse(localStorage.getItem("admin_orders") || "[]");

      // Build authoritative status map from admin_orders
      const adminStatusMap = new Map<string, string>();
      adminOrders.forEach((ao: any) => {
        const cleanId = String(ao.id || '').replace(/^#/, '').trim();
        if (cleanId && ao.status) {
          adminStatusMap.set(cleanId, ao.status);
        }
      });

      const list: any[] = [];
      const seen = new Set<string>();

      // 1. Process customer orders from local storage
      userOrdersLocal.forEach((uo: any) => {
        const cleanId = String(uo.id || '').replace(/^#/, '').trim();
        if (!cleanId || seen.has(cleanId)) return;
        seen.add(cleanId);

        // Authoritative status: admin_orders priority over stale local status
        const resolvedStatus = adminStatusMap.get(cleanId) || uo.status || "Pending";
        const normalizedItems = normalizeOrderItems(uo.items, uo.product, uo.total || uo.subtotal);
        const firstItem = normalizedItems[0];
        const prodName = firstItem?.name || uo.product || "Ordered Dress";
        const count = normalizedItems.length - 1;

        list.push({
          id: cleanId,
          product: count > 0 ? `${prodName} +${count} more` : prodName,
          amount: uo.total || uo.subtotal || 0,
          status: resolvedStatus,
          date: uo.date || new Date().toLocaleDateString("en-GB"),
          items: normalizedItems,
          customerName: uo.customerName,
          address: uo.address,
          paymentMethod: uo.paymentMethod,
          paymentStatus: uo.paymentStatus
        });
      });

      // 2. Process admin recorded orders that belong to this customer
      const userPhoneClean = (user.phone || '').replace(/\D/g, '').slice(-10);
      const userNameClean = (user.name || '').trim().toLowerCase();

      adminOrders.forEach((ao: any) => {
        const cleanId = String(ao.id || '').replace(/^#/, '').trim();
        if (!cleanId || seen.has(cleanId)) return;

        const aoPhoneClean = String(ao.phone || '').replace(/\D/g, '').slice(-10);
        const aoNameClean = String(ao.customer || '').trim().toLowerCase();

        const matches = 
          (userPhoneClean && aoPhoneClean && userPhoneClean === aoPhoneClean) ||
          (userNameClean && aoNameClean && userNameClean === aoNameClean);

        if (matches) {
          seen.add(cleanId);
          const normalizedItems = normalizeOrderItems(ao.items, ao.product, ao.amount);
          const firstItem = normalizedItems[0];
          const prodName = firstItem?.name || ao.product || "Ordered Dress";
          const count = normalizedItems.length - 1;

          list.push({
            id: cleanId,
            product: count > 0 ? `${prodName} +${count} more` : prodName,
            amount: ao.amount || 0,
            status: ao.status || "Pending",
            date: ao.date || new Date().toLocaleDateString("en-GB"),
            items: normalizedItems,
            customerName: ao.customer,
            address: ao.address,
            paymentMethod: ao.paymentMethod,
            paymentStatus: ao.paymentStatus
          });
        }
      });

      setUserOrders(list);
    } catch (e) {
      console.error("Error loading orders from storage:", e);
    }
  }, [user]);

  const fetchLiveOrdersFromDB = useCallback(async () => {
    if (!user) return;
    try {
      setIsSyncingOrders(true);
      const res = await adminApi.getOrders();
      const dbOrders = res?.orders || res?.data?.orders || (Array.isArray(res) ? res : []);
      if (Array.isArray(dbOrders) && dbOrders.length > 0) {
        const userPhoneClean = (user.phone || '').replace(/\D/g, '').slice(-10);
        const userNameClean = (user.name || '').trim().toLowerCase();

        const currentLocal = JSON.parse(localStorage.getItem("user_orders") || "[]");
        const localIds = new Set(currentLocal.map((o: any) => String(o.id || '').replace(/^#/, '').trim()));

        let changed = false;
        const updatedLocal = [...currentLocal];

        dbOrders.forEach((dbo: any) => {
          const dbId = String(dbo.order_number || dbo.id || '').replace(/^#/, '').trim();
          const dbPhoneClean = String(dbo.customer_phone || '').replace(/\D/g, '').slice(-10);
          const dbNameClean = String(dbo.customer_name || '').trim().toLowerCase();

          const matches = 
            (userPhoneClean && dbPhoneClean && userPhoneClean === dbPhoneClean) ||
            (userNameClean && dbNameClean && userNameClean === dbNameClean) ||
            localIds.has(dbId);

          if (matches) {
            const rawStatus = dbo.status || 'pending';
            const formattedStatus = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase();
            const normalizedItems = normalizeOrderItems(dbo.items, dbo.product, dbo.total_amount || dbo.subtotal);

            const idx = updatedLocal.findIndex((o: any) => String(o.id || '').replace(/^#/, '').trim() === dbId);
            if (idx >= 0) {
              if (updatedLocal[idx].status !== formattedStatus) {
                updatedLocal[idx].status = formattedStatus;
                changed = true;
              }
              if ((!updatedLocal[idx].items || updatedLocal[idx].items.length === 0) && normalizedItems.length > 0) {
                updatedLocal[idx].items = normalizedItems;
                changed = true;
              }
            } else {
              const firstItem = normalizedItems[0];
              const prodName = firstItem?.name || "Ordered Dress";
              const count = normalizedItems.length - 1;
              updatedLocal.unshift({
                id: dbId,
                customerName: dbo.customer_name,
                phone: dbo.customer_phone,
                address: typeof dbo.shipping_address === 'string' ? dbo.shipping_address : Object.values(dbo.shipping_address || {}).filter(Boolean).join(', '),
                paymentMethod: dbo.payment_method?.toUpperCase() || 'COD',
                paymentStatus: dbo.payment_status || 'Pending',
                status: formattedStatus,
                subtotal: parseFloat(dbo.subtotal || dbo.total_amount || 0),
                total: parseFloat(dbo.total_amount || 0),
                date: dbo.created_at ? new Date(dbo.created_at).toLocaleDateString("en-GB") : new Date().toLocaleDateString("en-GB"),
                items: normalizedItems
              });
              changed = true;
            }
          }
        });

        if (changed) {
          localStorage.setItem("user_orders", JSON.stringify(updatedLocal));
        }

        // Refresh UI state with authoritative database records
        loadOrdersFromStorage();
      }
    } catch (e) {
      console.warn("Could not sync orders from database:", e);
    } finally {
      setIsSyncingOrders(false);
    }
  }, [user, loadOrdersFromStorage]);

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

      // 1. Immediate local render
      loadOrdersFromStorage();

      // 2. Real-time background sync with backend / database
      fetchLiveOrdersFromDB();

      // 3. Multi-tab event listeners (storage & custom naveen_order_updated event)
      const handleSync = () => {
        loadOrdersFromStorage();
      };
      window.addEventListener('storage', handleSync);
      window.addEventListener('naveen_order_updated', handleSync);

      return () => {
        window.removeEventListener('storage', handleSync);
        window.removeEventListener('naveen_order_updated', handleSync);
      };
    }
  }, [user, router, loadOrdersFromStorage, fetchLiveOrdersFromDB]);

  const getStatusBadge = (status: string) => {
    const s = String(status || 'Pending').toLowerCase();
    if (s === 'delivered') return { label: 'Delivered', cls: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' };
    if (s === 'shipped') return { label: 'Shipped', cls: 'bg-blue-500/20 text-blue-400 border border-blue-500/30' };
    if (s === 'processing') return { label: 'Processing', cls: 'bg-amber-500/20 text-amber-300 border border-amber-500/30' };
    if (s === 'confirmed') return { label: 'Confirmed', cls: 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' };
    if (s === 'cancelled') return { label: 'Cancelled', cls: 'bg-rose-500/20 text-rose-400 border border-rose-500/30' };
    return { label: 'Pending', cls: 'bg-brand-gold/20 text-brand-gold border border-brand-gold/30' };
  };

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
                <div className="mb-8 border-b border-brand-gold/20 pb-4 flex justify-between items-center">
                  <h2 className="text-2xl font-serif text-brand-gold uppercase tracking-widest">Order History</h2>
                  <button
                    onClick={() => {
                      loadOrdersFromStorage();
                      fetchLiveOrdersFromDB();
                    }}
                    disabled={isSyncingOrders}
                    className="text-xs uppercase tracking-wider text-brand-gold hover:text-white flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    title="Sync with database"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncingOrders ? 'animate-spin' : ''}`} />
                    {isSyncingOrders ? 'Checking DB...' : 'Live Status'}
                  </button>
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
                    {userOrders.map((order: any, idx: number) => {
                      const badge = getStatusBadge(order.status);
                      const isExpanded = !!expandedOrders[order.id];
                      const items = order.items && order.items.length > 0 ? order.items : [];

                      return (
                        <div 
                          key={order.id || idx} 
                          className="bg-brand-dark border border-brand-gold/25 hover:border-brand-gold/45 rounded-xl transition-all shadow-md overflow-hidden"
                        >
                          {/* Order Header Card */}
                          <div 
                            onClick={() => toggleOrderExpand(order.id)}
                            className="p-5 md:p-6 cursor-pointer hover:bg-brand-light/10 transition-colors"
                          >
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                              <div className="space-y-1.5 flex-1">
                                <div className="flex items-center gap-3 flex-wrap">
                                  <span className="text-brand-gold font-bold font-mono text-sm tracking-wide">
                                    {order.id}
                                  </span>
                                  <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${badge.cls}`}>
                                    {badge.label}
                                  </span>
                                </div>
                                
                                <p className="text-sm text-gray-200 font-medium">
                                  {order.product}
                                </p>
                                
                                <p className="text-xs text-gray-400">
                                  Placed on {order.date}
                                </p>

                                {badge.label === 'Shipped' && (
                                  <p className="text-xs text-blue-300 mt-2 flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/20 px-2.5 py-1 rounded-md w-fit">
                                    <Truck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                                    <span>Dispatched &amp; in transit with courier</span>
                                  </p>
                                )}
                                {badge.label === 'Delivered' && (
                                  <p className="text-xs text-emerald-300 mt-2 flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md w-fit">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                    <span>Delivered successfully to your address</span>
                                  </p>
                                )}

                                {/* Interactive Mini Thumbnails Preview */}
                                {items.length > 0 && (
                                  <div className="pt-2 flex items-center gap-2 flex-wrap">
                                    <span className="text-[11px] text-brand-gold/70 uppercase tracking-wider">
                                      Dresses:
                                    </span>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      {items.slice(0, 4).map((it: any, itIdx: number) => {
                                        const dressHref = `/product/${encodeURIComponent(it.productId || it.id)}${it.category ? `?category=${encodeURIComponent(it.category)}` : ''}`;
                                        return (
                                          <Link
                                            key={itIdx}
                                            href={dressHref}
                                            onClick={(e) => e.stopPropagation()}
                                            title={`Click to view dress: ${it.name}`}
                                            className="group/thumb relative w-10 h-12 rounded-md overflow-hidden border border-brand-gold/30 hover:border-brand-gold bg-brand-light/30 transition-all hover:scale-105 shrink-0"
                                          >
                                            {it.image ? (
                                              <img
                                                src={it.image}
                                                alt={it.name}
                                                className="w-full h-full object-cover"
                                              />
                                            ) : (
                                              <div className="w-full h-full flex items-center justify-center text-brand-gold/40">
                                                <Package className="w-4 h-4" />
                                              </div>
                                            )}
                                          </Link>
                                        );
                                      })}
                                      {items.length > 4 && (
                                        <span className="text-[11px] text-brand-gold font-mono">
                                          +{items.length - 4} more
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Amount & Expand Toggle Button */}
                              <div className="text-left md:text-right w-full md:w-auto border-t border-brand-gold/10 md:border-0 pt-4 md:pt-0 shrink-0 flex flex-row md:flex-col justify-between md:justify-center items-center md:items-end gap-2">
                                <div>
                                  <div className="text-xs text-gray-400 uppercase tracking-widest mb-0.5">Total Amount</div>
                                  <div className="text-xl font-bold text-brand-gold">₹{order.amount.toLocaleString("en-IN")}</div>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleOrderExpand(order.id);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-brand-gold/40 text-brand-gold hover:text-white hover:border-brand-gold hover:bg-brand-gold/10 text-xs font-semibold uppercase tracking-wider transition-all mt-1"
                                >
                                  <span>{isExpanded ? "Hide Dresses" : `View Dresses (${items.length || 1})`}</span>
                                  {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Expanded Dresses / Products Section */}
                          {isExpanded && (
                            <div className="px-5 pb-5 md:px-6 md:pb-6 pt-2 border-t border-brand-gold/20 bg-brand-light/10 space-y-4">
                              <div className="flex items-center justify-between pt-2">
                                <h4 className="text-xs uppercase tracking-widest font-semibold text-brand-gold flex items-center gap-1.5">
                                  <ShoppingBag className="w-3.5 h-3.5" />
                                  Ordered Products &amp; Dresses ({items.length})
                                </h4>
                                <span className="text-[11px] text-gray-400 italic">
                                  Click any dress to view full details
                                </span>
                              </div>

                              <div className="grid grid-cols-1 gap-3">
                                {items.map((item: any, itemIdx: number) => {
                                  const dressHref = `/product/${encodeURIComponent(item.productId || item.id)}${item.category ? `?category=${encodeURIComponent(item.category)}` : ''}`;

                                  return (
                                    <div
                                      key={itemIdx}
                                      onClick={() => router.push(dressHref)}
                                      className="group flex items-center justify-between gap-4 p-3.5 bg-brand-dark/90 hover:bg-brand-dark border border-brand-gold/20 hover:border-brand-gold rounded-xl transition-all cursor-pointer shadow-sm hover:shadow-brand-gold/5"
                                    >
                                      {/* Dress Thumbnail Image */}
                                      <div className="flex items-center gap-3.5 min-w-0">
                                        <div className="relative w-16 h-20 sm:w-20 sm:h-24 rounded-lg overflow-hidden bg-brand-light/20 border border-brand-gold/30 group-hover:border-brand-gold shrink-0 transition-colors">
                                          {item.image ? (
                                            <img
                                              src={item.image}
                                              alt={item.name}
                                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                          ) : (
                                            <div className="w-full h-full flex items-center justify-center text-brand-gold/40">
                                              <Package className="w-6 h-6" />
                                            </div>
                                          )}
                                        </div>

                                        {/* Dress Information */}
                                        <div className="min-w-0 space-y-1">
                                          <p className="text-sm sm:text-base font-medium text-white group-hover:text-brand-gold transition-colors line-clamp-1">
                                            {item.name}
                                          </p>

                                          <div className="flex items-center gap-2 flex-wrap text-xs">
                                            <span className="font-mono text-gray-400 bg-brand-light/30 px-2 py-0.5 rounded text-[11px] border border-brand-gold/10">
                                              #{item.productId}
                                            </span>

                                            {(item.size || item.blouseOption) && (
                                              <span className="text-amber-300/90 bg-amber-500/10 px-2 py-0.5 rounded text-[11px] border border-amber-500/20">
                                                {item.blouseOption || item.size}
                                              </span>
                                            )}

                                            {item.category && (
                                              <span className="text-brand-gold-light bg-brand-gold/10 px-2 py-0.5 rounded text-[11px] border border-brand-gold/20">
                                                {item.category}
                                              </span>
                                            )}
                                          </div>

                                          <p className="text-xs text-gray-400 pt-0.5">
                                            Qty: <span className="text-white font-medium">{item.quantity}</span>
                                            <span className="mx-1.5 text-gray-600">&bull;</span>
                                            Price: <span className="text-brand-gold font-semibold">₹{Number(item.price).toLocaleString("en-IN")}</span>
                                          </p>
                                        </div>
                                      </div>

                                      {/* Direct Navigation Button */}
                                      <Link
                                        href={dressHref}
                                        onClick={(e) => e.stopPropagation()}
                                        className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-brand-gold/60 text-brand-gold group-hover:bg-brand-gold group-hover:text-brand-dark text-xs uppercase tracking-wider font-semibold transition-all shadow-sm"
                                      >
                                        <span>View Dress</span>
                                        <ExternalLink className="w-3.5 h-3.5" />
                                      </Link>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Order Shipping / Payment Meta */}
                              {(order.address || order.paymentMethod) && (
                                <div className="mt-3 pt-3 border-t border-brand-gold/10 text-xs text-gray-400 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-brand-dark/40 px-3.5 py-2.5 rounded-lg">
                                  {order.address && (
                                    <div className="flex items-start gap-1.5">
                                      <MapPin className="w-3.5 h-3.5 text-brand-gold shrink-0 mt-0.5" />
                                      <span className="line-clamp-1">Delivered to: {order.address}</span>
                                    </div>
                                  )}
                                  {order.paymentMethod && (
                                    <div className="text-brand-gold-light shrink-0">
                                      Payment Method: <span className="text-white font-medium">{order.paymentMethod}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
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
