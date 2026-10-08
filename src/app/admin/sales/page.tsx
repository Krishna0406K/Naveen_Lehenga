"use client";

import { useAdmin } from "@/context/AdminContext";
import { BarChart3, TrendingUp } from "lucide-react";

export default function AdminSales() {
  const { orders } = useAdmin();
  const totalSales = orders.reduce((sum, order) => sum + order.amount, 0);

  return (
    <div className="space-y-6 pb-20">
      <h1 className="text-2xl font-bold text-gray-900">Sales Report</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">Today's Sales</p>
          <h3 className="text-2xl font-bold text-gray-900">₹{orders.length > 0 ? orders[0].amount.toLocaleString('en-IN') : 0}</h3>
          <p className="text-xs text-green-600 mt-1 flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Latest order</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">This Week</p>
          <h3 className="text-2xl font-bold text-gray-900">₹82,400</h3>
          <p className="text-xs text-green-600 mt-1 flex items-center gap-1"><TrendingUp className="w-3 h-3" /> +5% from last week</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">This Month</p>
          <h3 className="text-2xl font-bold text-gray-900">₹3,45,000</h3>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">Total Sales</p>
          <h3 className="text-2xl font-bold text-brand-gold">₹{totalSales.toLocaleString('en-IN')}</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mock Chart Area */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col h-96">
          <h3 className="font-bold text-gray-900 mb-6">Sales Over Time</h3>
          <div className="flex-1 border-b border-l border-gray-200 flex items-end justify-between px-4 pb-4 gap-2">
            {/* Mock Bars */}
            {[40, 65, 30, 80, 50, 95, 70].map((h, i) => (
              <div key={i} className="w-full bg-brand-gold/80 hover:bg-brand-gold rounded-t transition-colors relative group" style={{ height: `${h}%` }}>
                <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                  ₹{h * 1000}
                </span>
              </div>
            ))}
          </div>
          <div className="flex justify-between px-4 pt-4 text-xs text-gray-500 font-medium uppercase">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>
        </div>

        {/* Mock Category Chart Area */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col h-96">
          <h3 className="font-bold text-gray-900 mb-6">Sales by Category</h3>
          <div className="flex-1 flex flex-col justify-center gap-6 px-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium text-gray-700">Sarees</span>
                <span className="font-bold text-gray-900">45%</span>
              </div>
              <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-brand-gold w-[45%]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium text-gray-700">Lehengas</span>
                <span className="font-bold text-gray-900">30%</span>
              </div>
              <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-orange-400 w-[30%]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium text-gray-700">Suits</span>
                <span className="font-bold text-gray-900">15%</span>
              </div>
              <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-400 w-[15%]" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium text-gray-700">Kurtis</span>
                <span className="font-bold text-gray-900">10%</span>
              </div>
              <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-green-400 w-[10%]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
