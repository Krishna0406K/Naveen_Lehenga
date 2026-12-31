"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Package, 
  Users, 
  BarChart3, 
  Settings, 
  LogOut,
  ChevronDown
} from "lucide-react";
import { useState } from "react";
import { clearAdminActivity } from "./AdminAuthGuard";
import { useAuth } from "@/context/AuthContext";

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const [isProductsOpen, setIsProductsOpen] = useState(true);

  const isActive = (path: string) => pathname === path;

  return (
    <div className="w-64 bg-white border-r border-gray-200 h-screen flex flex-col shrink-0">
      {/* Brand */}
      <div className="h-16 flex items-center justify-center border-b border-gray-200 px-6 shrink-0">
        <h1 className="text-xl font-serif font-bold text-gray-900 tracking-wider">NAVEEN <span className="text-brand-gold">ADMIN</span></h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        <Link 
          href="/admin" 
          className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${isActive('/admin') ? 'bg-gray-100 text-brand-dark font-medium' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
        >
          <LayoutDashboard className="w-5 h-5" />
          Dashboard
        </Link>

        {/* Products Dropdown */}
        <div>
          <button 
            onClick={() => setIsProductsOpen(!isProductsOpen)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-md text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
          >
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-5 h-5" />
              <span>Products</span>
            </div>
            <ChevronDown className={`w-4 h-4 transition-transform ${isProductsOpen ? 'rotate-180' : ''}`} />
          </button>
          
          {isProductsOpen && (
            <div className="mt-1 ml-9 space-y-1">
              <Link 
                href="/admin/products" 
                className={`block px-3 py-2 rounded-md text-sm transition-colors ${isActive('/admin/products') ? 'bg-gray-100 text-brand-dark font-medium' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
              >
                All Products
              </Link>
              <Link 
                href="/admin/products/add" 
                className={`block px-3 py-2 rounded-md text-sm transition-colors ${isActive('/admin/products/add') ? 'bg-gray-100 text-brand-dark font-medium' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
              >
                Add Product
              </Link>
            </div>
          )}
        </div>

        <Link 
          href="/admin/orders" 
          className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${isActive('/admin/orders') ? 'bg-gray-100 text-brand-dark font-medium' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
        >
          <Package className="w-5 h-5" />
          Orders
        </Link>

        <Link 
          href="/admin/customers" 
          className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${isActive('/admin/customers') ? 'bg-gray-100 text-brand-dark font-medium' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
        >
          <Users className="w-5 h-5" />
          Customers
        </Link>

        <Link 
          href="/admin/sales" 
          className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${isActive('/admin/sales') ? 'bg-gray-100 text-brand-dark font-medium' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
        >
          <BarChart3 className="w-5 h-5" />
          Sales
        </Link>
        
        <Link 
          href="/admin/settings" 
          className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${isActive('/admin/settings') ? 'bg-gray-100 text-brand-dark font-medium' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
        >
          <Settings className="w-5 h-5" />
          Settings
        </Link>
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-gray-200 shrink-0">
        <button
          onClick={() => {
            clearAdminActivity();
            logout();
            router.replace("/admin/login");
          }}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-red-600 hover:bg-red-50 transition-colors text-left font-medium cursor-pointer"
        >
          <LogOut className="w-5 h-5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
