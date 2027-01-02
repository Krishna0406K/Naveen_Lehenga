"use client";

import { Search } from "lucide-react";

import { useAdmin } from "@/context/AdminContext";

export default function AdminCustomers() {
  const { customers, orders, loadStatus, refreshCustomers } = useAdmin();
  const orderTotalsAvailable = loadStatus.orders === "ready" || orders.length > 0;

  return (
    <div className="space-y-6 pb-20">
      <h1 className="text-2xl font-bold text-gray-900">Customers</h1>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="relative w-full md:w-96">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search customers..." 
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold/50"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th className="px-6 py-3 font-medium">Customer Name</th>
                <th className="px-6 py-3 font-medium">Contact</th>
                <th className="px-6 py-3 font-medium text-center">Total Orders</th>
                <th className="px-6 py-3 font-medium">Total Spent</th>
                <th className="px-6 py-3 font-medium">Last Order</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {customers.length === 0 && (
                <tr>
                  <td colSpan={6} role="status" className="p-8 text-center text-gray-500">
                    {loadStatus.customers === "loading" && "Loading customers…"}
                    {loadStatus.customers === "error" && (
                      <>
                        Unable to load customers.{" "}
                        <button type="button" className="underline" onClick={() => void refreshCustomers()}>
                          Retry
                        </button>
                      </>
                    )}
                    {loadStatus.customers === "ready" && "No customers found."}
                  </td>
                </tr>
              )}
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-brand-gold/20 text-brand-dark flex items-center justify-center font-bold text-sm shrink-0">
                        {c.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-gray-900">{c.name}</div>
                        <div className="text-xs text-gray-500">{c.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-gray-900">{c.email}</div>
                    <div className="text-xs text-gray-500">{c.phone}</div>
                  </td>
                  <td className="px-6 py-4 text-center font-bold text-gray-900">{orderTotalsAvailable ? c.orders : "—"}</td>
                  <td className="px-6 py-4 font-bold text-gray-900">{orderTotalsAvailable ? `Rs. ${c.spent.toLocaleString('en-IN')}` : '—'}</td>
                  <td className="px-6 py-4 text-gray-500">{orderTotalsAvailable ? c.lastOrder : "—"}</td>
                  <td className="px-6 py-4 text-right">
                    <button className="px-3 py-1.5 text-xs border border-gray-200 rounded text-gray-600 hover:bg-gray-50 hover:text-brand-dark transition-colors font-medium">
                      View Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
