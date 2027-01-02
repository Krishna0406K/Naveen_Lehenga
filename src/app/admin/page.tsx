"use client";

import { useAdmin } from "@/context/AdminContext";
import { ShoppingBag, Package, Users, IndianRupee } from "lucide-react";
import Link from "next/link";

export default function AdminDashboard() {
  const { products, orders, customers, loadStatus } = useAdmin();
  const showProducts = products.length > 0 || loadStatus.products === "ready";
  const showOrders = orders.length > 0 || loadStatus.orders === "ready";
  const showCustomers = customers.length > 0 || loadStatus.customers === "ready";

  const totalProducts = products.length;
  const totalOrders = orders.length;
  const pendingOrders = orders.filter(o => o.status === "Pending" || o.status === "Processing").length;
  const totalSales = orders.reduce((sum, order) => sum + order.amount, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Products</p>
            <h3 className="text-2xl font-bold text-gray-900">{showProducts ? totalProducts : "—"}</h3>
            <p className="text-xs text-brand-gold mt-1">Live in Catalog</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Orders</p>
            <h3 className="text-2xl font-bold text-gray-900">{showOrders ? totalOrders : "—"}</h3>
            <p className="text-xs text-orange-600 mt-1">{showOrders ? `${pendingOrders} Pending` : ""}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-green-50 text-green-600 rounded-lg">
            <IndianRupee className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Sales</p>
            <h3 className="text-2xl font-bold text-gray-900">{showOrders ? `₹${totalSales.toLocaleString('en-IN')}` : '—'}</h3>
            <p className="text-xs text-gray-500 mt-1">Lifetime Revenue</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-orange-50 text-orange-600 rounded-lg">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Customers</p>
            <h3 className="text-2xl font-bold text-gray-900">{showCustomers ? customers.length : "—"}</h3>
            <p className="text-xs text-gray-500 mt-1">Total Registered</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
            <h2 className="text-lg font-bold text-gray-900">Recent Orders</h2>
            <Link href="/admin/orders" className="text-sm text-brand-gold hover:underline">View All</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                  <th className="px-6 py-3 font-medium">Order ID</th>
                  <th className="px-6 py-3 font-medium">Date &amp; Time</th>
                  <th className="px-6 py-3 font-medium">Customer</th>
                  <th className="px-6 py-3 font-medium">Product</th>
                  <th className="px-6 py-3 font-medium">Amount</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-500 text-sm">
                      {loadStatus.orders === "loading" && "Loading orders…"}
                      {loadStatus.orders === "error" && "Unable to load orders."}
                      {loadStatus.orders === "ready" && "No orders placed yet."}
                    </td>
                  </tr>
                ) : (
                  orders.slice(0, 5).map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-gray-900 font-mono text-xs">{order.id}</td>
                      <td className="px-6 py-4 text-gray-500 text-xs whitespace-nowrap">{order.date}</td>
                      <td className="px-6 py-4 text-gray-600">{order.customer}</td>
                      <td className="px-6 py-4 text-gray-600 line-clamp-1">{order.product}</td>
                      <td className="px-6 py-4 font-medium text-gray-900">₹{order.amount.toLocaleString('en-IN')}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium
                          ${order.status === 'Delivered' ? 'bg-green-100 text-green-700' : ''}
                          ${order.status === 'Shipped' ? 'bg-blue-100 text-blue-700' : ''}
                          ${order.status === 'Processing' ? 'bg-orange-100 text-orange-700' : ''}
                          ${order.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' : ''}
                          ${order.status === 'Cancelled' ? 'bg-red-100 text-red-700' : ''}
                        `}>
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions & Store Summary */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm flex flex-col">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              Store Quick Actions
            </h2>
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <Link 
                href="/admin/products/add" 
                className="w-full flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-brand-gold/10 border border-gray-100 text-sm font-medium text-gray-800 transition-colors"
              >
                <span>+ Add New Product</span>
                <span className="text-xs text-brand-gold font-bold">&rarr;</span>
              </Link>
              <Link 
                href="/admin/orders" 
                className="w-full flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-brand-gold/10 border border-gray-100 text-sm font-medium text-gray-800 transition-colors"
              >
                <span>📦 Manage Orders ({showOrders ? orders.length : "—"})</span>
                <span className="text-xs text-brand-gold font-bold">&rarr;</span>
              </Link>
              <Link 
                href="/admin/customers" 
                className="w-full flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-brand-gold/10 border border-gray-100 text-sm font-medium text-gray-800 transition-colors"
              >
                <span>👥 Customer Directory ({showCustomers ? customers.length : "—"})</span>
                <span className="text-xs text-brand-gold font-bold">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
