"use client";

import Image from "next/image";
import { useAdmin, type Order } from "@/context/AdminContext";
import { Search, Eye, X, Phone, MapPin, CreditCard, Banknote, ImageOff } from "lucide-react";
import { useState } from "react";

const productImageHosts = new Set(["res.cloudinary.com", "images.unsplash.com"]);

function getImageSource(source?: string) {
  const value = source?.trim();
  if (!value) return undefined;
  if (/^\/(?:[\w.-]+\/)*[\w.-]+\.(?:avif|gif|jpe?g|png|webp)(?:\?|$)/i.test(value)) {
    return value;
  }

  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.port && !url.username && !url.password && productImageHosts.has(url.hostname)) {
      return url.href;
    }
  } catch {
    return undefined;
  }
}

function OrderItemThumbnail({ image, catalogImage, className }: {
  image?: string;
  catalogImage?: string;
  className: string;
}) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const source = [getImageSource(image), getImageSource(catalogImage)]
    .find(value => value && !failedSources.includes(value));

  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-gray-100 ${className}`}>
      {source ? (
        <Image
          src={source}
          alt=""
          fill
          sizes="64px"
          className="object-cover"
          onError={() => setFailedSources(previous => [...previous, source])}
        />
      ) : (
        <ImageOff role="img" aria-label="Product image unavailable" className="h-4 w-4 text-gray-400" />
      )}
    </span>
  );
}

export default function AdminOrders() {
  const { orders, products, updateOrderStatus, loadStatus } = useAdmin();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const catalogImages = new Map(products.map(product => [String(product.id), product.image]));

  const filteredOrders = orders.filter(o => {
    const matchesSearch = 
      o.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
      o.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.phone && o.phone.includes(searchTerm));
    const matchesStatus = statusFilter === "All" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage customer orders placed via COD and Online Payment</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search order ID, customer name or phone..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50 text-sm"
          />
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none flex-1 md:w-auto text-gray-700 bg-white"
          >
            <option value="All">All Statuses ({orders.length})</option>
            <option value="Pending">Pending</option>
            <option value="Processing">Processing</option>
            <option value="Shipped">Shipped</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {orders.length === 0 && loadStatus.orders !== "ready" ? (
          <p role="status" className="p-12 text-center text-sm text-gray-500">
            {loadStatus.orders === "loading" ? "Loading orders…" : "Unable to load orders."}
          </p>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="text-lg font-bold text-gray-900 mb-2">No Orders Found</h3>
            <p className="text-gray-500 text-sm">Customer orders will appear here automatically when placed.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b border-gray-100">
                  <th className="px-6 py-3 font-semibold">Order ID</th>
                  <th className="px-6 py-3 font-semibold">Products</th>
                  <th className="px-6 py-3 font-semibold">Date &amp; Time</th>
                  <th className="px-6 py-3 font-semibold">Customer</th>
                  <th className="px-6 py-3 font-semibold">Payment</th>
                  <th className="px-6 py-3 font-semibold">Amount</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredOrders.map((order) => {
                  const firstItem = order.items?.[0];
                  const moreItems = (order.items?.length ?? 1) - 1;
                  return <tr key={order.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-6 py-4 font-bold text-gray-900 font-mono text-xs">{order.id}</td>
                    <td className="px-6 py-4">
                      <div className="flex min-w-36 items-center gap-3">
                        <OrderItemThumbnail
                          image={firstItem?.image}
                          catalogImage={catalogImages.get(String(firstItem?.productId || firstItem?.id || ""))}
                          className="h-12 w-11"
                        />
                        <div className="min-w-0 max-w-48">
                          <p className="line-clamp-2 text-xs font-semibold text-gray-900">{firstItem?.name || order.product}</p>
                          {moreItems > 0 && <p className="mt-0.5 text-[11px] text-gray-500">+{moreItems} more</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs whitespace-nowrap">{order.date}</td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{order.customer}</div>
                      {order.phone && <div className="text-[11px] text-gray-400 font-mono mt-0.5">{order.phone}</div>}
                    </td>
                    <td className="px-6 py-4">
                      {order.paymentMethod === 'ONLINE' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CreditCard className="w-3 h-3" /> Online Paid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                          <Banknote className="w-3 h-3" /> COD
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900">₹{order.amount.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-4">
                      <select 
                        value={order.status}
                        onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                        className={`text-xs font-bold rounded-full px-3 py-1 border-none focus:ring-2 cursor-pointer outline-none
                          ${order.status === 'Delivered' ? 'bg-green-100 text-green-700' : ''}
                          ${order.status === 'Shipped' ? 'bg-blue-100 text-blue-700' : ''}
                          ${order.status === 'Processing' ? 'bg-orange-100 text-orange-700' : ''}
                          ${order.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' : ''}
                          ${order.status === 'Cancelled' ? 'bg-red-100 text-red-700' : ''}
                        `}
                      >
                        <option value="Pending" className="bg-white text-gray-900">Pending</option>
                        <option value="Processing" className="bg-white text-gray-900">Processing</option>
                        <option value="Shipped" className="bg-white text-gray-900">Shipped</option>
                        <option value="Delivered" className="bg-white text-gray-900">Delivered</option>
                        <option value="Cancelled" className="bg-white text-gray-900">Cancelled</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => setSelectedOrder(order)}
                        className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg text-gray-700 hover:bg-brand-gold hover:text-brand-dark transition-all font-medium inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4">
              <div>
                <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                  Order {selectedOrder.id}
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                    selectedOrder.status === 'Delivered' ? 'bg-green-100 text-green-700' :
                    selectedOrder.status === 'Shipped' ? 'bg-blue-100 text-blue-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {selectedOrder.status}
                  </span>
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Placed on {selectedOrder.date}</p>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-gray-700">
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <h4 className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-2">Customer & Delivery Info</h4>
                <p className="font-semibold text-gray-900">{selectedOrder.customer}</p>
                {selectedOrder.phone && (
                  <p className="text-xs text-gray-600 flex items-center gap-1.5 mt-1 font-mono">
                    <Phone className="w-3.5 h-3.5 text-gray-400" /> {selectedOrder.phone}
                  </p>
                )}
                {selectedOrder.address && (
                  <p className="text-xs text-gray-600 flex items-start gap-1.5 mt-1.5">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" /> {selectedOrder.address}
                  </p>
                )}
              </div>

              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <h4 className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-2">Payment Details</h4>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-500">Method:</span>
                  <span className="font-bold text-gray-900">
                    {selectedOrder.paymentMethod === 'ONLINE' ? 'Online Payment (Prepaid)' : 'Cash on Delivery (COD)'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm font-bold text-gray-900 mt-2 pt-2 border-t border-gray-200">
                  <span>Total Amount:</span>
                  <span className="text-base text-brand-dark">₹{selectedOrder.amount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {selectedOrder.items && selectedOrder.items.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-2">Items Ordered</h4>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {selectedOrder.items.map((item, i) => (
                      <div key={i} className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 p-2 text-xs">
                        <div className="flex min-w-0 items-center gap-3">
                          <OrderItemThumbnail
                            image={item.image}
                            catalogImage={catalogImages.get(String(item.productId || item.id || ""))}
                            className="h-16 w-14"
                          />
                          <div className="min-w-0">
                            <p className="break-words font-medium text-gray-900">{item.name}</p>
                            <p className="break-words text-[10px] text-gray-500">
                              {(item.productId || item.id) && `ID: ${item.productId || item.id}`}
                              {item.size && ` • Size: ${item.size}`}
                              {item.color && ` • Color: ${item.color}`}
                              {item.blouseOption && ` • Blouse: ${item.blouseOption}`}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className="text-gray-400">{item.quantity} × </span>
                          <span className="font-bold text-gray-900">₹{item.price.toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2.5 bg-gray-900 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
