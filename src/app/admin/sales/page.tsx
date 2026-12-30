"use client";

import { useAdmin } from "@/context/AdminContext";
import { BarChart3, TrendingUp, ShoppingBag, IndianRupee } from "lucide-react";

export default function AdminSales() {
  const { orders } = useAdmin();

  const totalSales = orders.reduce((sum, order) => sum + (order.amount || 0), 0);
  const avgOrderValue = orders.length > 0 ? Math.round(totalSales / orders.length) : 0;
  
  // Delivered & Active orders
  const activeOrders = orders.filter(o => o.status !== "Cancelled");
  const activeSales = activeOrders.reduce((sum, o) => sum + (o.amount || 0), 0);

  // Compute breakdown by category from real order items
  const categoryCounts: Record<string, number> = {};
  let totalItemsCount = 0;
  orders.forEach(ord => {
    (ord.items || []).forEach(item => {
      const cat = (item.name || "").toLowerCase().includes("saree") ? "Sarees"
        : (item.name || "").toLowerCase().includes("lehenga") ? "Lehengas"
        : (item.name || "").toLowerCase().includes("suit") ? "Suits"
        : (item.name || "").toLowerCase().includes("kurti") ? "Kurtis"
        : "Traditional Wear";
      categoryCounts[cat] = (categoryCounts[cat] || 0) + (item.quantity || 1);
      totalItemsCount += (item.quantity || 1);
    });
  });

  const categories = Object.keys(categoryCounts).length > 0 
    ? Object.entries(categoryCounts).map(([name, count]) => ({
        name,
        count,
        percent: totalItemsCount > 0 ? Math.round((count / totalItemsCount) * 100) : 0
      }))
    : [
        { name: "Sarees", count: 1, percent: 100 }
      ];

  // Group real orders by day of week
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dayBuckets: Record<string, number> = { "Sun": 0, "Mon": 0, "Tue": 0, "Wed": 0, "Thu": 0, "Fri": 0, "Sat": 0 };
  orders.forEach(ord => {
    const d = new Date(ord.date);
    const dayName = isNaN(d.getTime()) ? "Mon" : days[d.getDay()];
    dayBuckets[dayName] = (dayBuckets[dayName] || 0) + (ord.amount || 0);
  });

  const maxDaySales = Math.max(...Object.values(dayBuckets), 1);

  return (
    <div className="space-y-6 pb-20">
      <h1 className="text-2xl font-bold text-gray-900">Sales Report</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">Total Orders</p>
          <h3 className="text-2xl font-bold text-gray-900">{orders.length}</h3>
          <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> Live from Supabase
          </p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">Average Order Value</p>
          <h3 className="text-2xl font-bold text-gray-900">₹{avgOrderValue.toLocaleString('en-IN')}</h3>
          <p className="text-xs text-gray-500 mt-1">Per checkout</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">Active Revenue</p>
          <h3 className="text-2xl font-bold text-gray-900">₹{activeSales.toLocaleString('en-IN')}</h3>
          <p className="text-xs text-green-600 mt-1">{activeOrders.length} confirmed orders</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">Total Gross Sales</p>
          <h3 className="text-2xl font-bold text-brand-gold">₹{totalSales.toLocaleString('en-IN')}</h3>
          <p className="text-xs text-gray-500 mt-1">Lifetime Revenue</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Real Dynamic Sales Chart */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col h-96">
          <h3 className="font-bold text-gray-900 mb-6 flex items-center justify-between">
            <span>Sales by Day of Week</span>
            <span className="text-xs text-gray-400 font-normal">Based on real order records</span>
          </h3>
          <div className="flex-1 border-b border-l border-gray-200 flex items-end justify-between px-4 pb-4 gap-2">
            {days.map((day) => {
              const amount = dayBuckets[day] || 0;
              const heightPercent = amount > 0 ? Math.max(15, Math.round((amount / maxDaySales) * 100)) : 4;
              return (
                <div 
                  key={day} 
                  className="w-full bg-brand-gold/80 hover:bg-brand-gold rounded-t transition-colors relative group" 
                  style={{ height: `${heightPercent}%` }}
                >
                  <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                    ₹{amount.toLocaleString('en-IN')}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between px-4 pt-4 text-xs text-gray-500 font-medium uppercase">
            {days.map(d => <span key={d}>{d}</span>)}
          </div>
        </div>

        {/* Real Category Distribution */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col h-96">
          <h3 className="font-bold text-gray-900 mb-6 flex items-center justify-between">
            <span>Sales by Category</span>
            <span className="text-xs text-gray-400 font-normal">Real items ordered</span>
          </h3>
          <div className="flex-1 flex flex-col justify-center gap-6 px-4 overflow-y-auto">
            {categories.map((cat, idx) => {
              const colors = ["bg-brand-gold", "bg-amber-500", "bg-emerald-500", "bg-blue-500", "bg-purple-500"];
              const color = colors[idx % colors.length];
              return (
                <div key={cat.name}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-gray-700">{cat.name} ({cat.count} items)</span>
                    <span className="font-bold text-gray-900">{cat.percent}%</span>
                  </div>
                  <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full ${color}`} style={{ width: `${Math.max(5, cat.percent)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
