"use client";

import { createContext, useContext, useState, ReactNode, useEffect } from "react";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: string;
  image: string;
  mrp?: number;
};

type Order = {
  id: string;
  customer: string;
  product: string;
  amount: number;
  status: string;
  date: string;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  orders: number;
  spent: number;
  lastOrder: string;
};

type AdminContextType = {
  products: Product[];
  addProduct: (product: Product) => void;
  updateProductStock: (id: string, newStock: number) => void;
  deleteProduct: (id: string) => void;
  orders: Order[];
  updateOrderStatus: (id: string, newStatus: string) => void;
  customers: Customer[];
};

const AdminContext = createContext<AdminContextType | undefined>(undefined);

const initialProducts: Product[] = [
  { id: "p1", name: "Red Banarasi Saree", category: "Sarees", price: 4999, stock: 12, status: "In Stock", image: "/hero.jpg" },
  { id: "p2", name: "Designer Lehenga", category: "Lehenga", price: 8499, stock: 3, status: "Low Stock", image: "/hero.jpg" },
  { id: "p3", name: "Pink Kurti", category: "Kurtis", price: 1299, stock: 0, status: "Out of Stock", image: "/hero.jpg" },
  { id: "p4", name: "Blue Silk Saree", category: "Sarees", price: 3499, stock: 25, status: "In Stock", image: "/hero.jpg" },
  { id: "p5", name: "Yellow Cotton Suit", category: "Suits", price: 2199, stock: 8, status: "In Stock", image: "/hero.jpg" },
];

const initialOrders: Order[] = [
  { id: "#ORD-1024", customer: "Rahul Sharma", product: "Banarasi Silk Saree", amount: 4999, status: "Processing", date: "02 Oct 2026" },
  { id: "#ORD-1023", customer: "Priya Singh", product: "Designer Lehenga", amount: 8499, status: "Shipped", date: "02 Oct 2026" },
  { id: "#ORD-1022", customer: "Anjali Gupta", product: "Cotton Kurti", amount: 1299, status: "Delivered", date: "01 Oct 2026" },
  { id: "#ORD-1021", customer: "Vikram Mehta", product: "Blue Silk Saree", amount: 3499, status: "Pending", date: "30 Sep 2026" },
];

const initialCustomers: Customer[] = [
  { id: "C101", name: "Rahul Sharma", email: "rahul@example.com", phone: "+91 98765 43210", address: "Delhi", orders: 4, spent: 24500, lastOrder: "02 Oct 2026" },
  { id: "C102", name: "Priya Singh", email: "priya@example.com", phone: "+91 98765 43211", address: "Mumbai", orders: 2, spent: 12000, lastOrder: "01 Oct 2026" },
];

export function AdminProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    // Load from local storage or use initial data
    const savedProducts = localStorage.getItem("admin_products");
    if (savedProducts) {
      setProducts(JSON.parse(savedProducts));
    } else {
      setProducts(initialProducts);
      localStorage.setItem("admin_products", JSON.stringify(initialProducts));
    }

    const savedOrders = localStorage.getItem("admin_orders");
    if (savedOrders) {
      setOrders(JSON.parse(savedOrders));
    } else {
      setOrders(initialOrders);
      localStorage.setItem("admin_orders", JSON.stringify(initialOrders));
    }

    const savedCustomers = localStorage.getItem("admin_customers");
    if (savedCustomers) {
      setCustomers(JSON.parse(savedCustomers));
    } else {
      setCustomers(initialCustomers);
      localStorage.setItem("admin_customers", JSON.stringify(initialCustomers));
    }
  }, []);

  const saveProducts = (newProducts: Product[]) => {
    setProducts(newProducts);
    localStorage.setItem("admin_products", JSON.stringify(newProducts));
  };

  const saveOrders = (newOrders: Order[]) => {
    setOrders(newOrders);
    localStorage.setItem("admin_orders", JSON.stringify(newOrders));
  };

  const addProduct = (product: Product) => {
    saveProducts([product, ...products]);
  };

  const updateProductStock = (id: string, newStock: number) => {
    saveProducts(
      products.map((p) => {
        if (p.id === id) {
          const status = newStock === 0 ? "Out of Stock" : newStock <= 5 ? "Low Stock" : "In Stock";
          return { ...p, stock: newStock, status };
        }
        return p;
      })
    );
  };

  const deleteProduct = (id: string) => {
    saveProducts(products.filter((p) => p.id !== id));
  };

  const updateOrderStatus = (id: string, newStatus: string) => {
    saveOrders(
      orders.map((o) => o.id === id ? { ...o, status: newStatus } : o)
    );
  };

  return (
    <AdminContext.Provider value={{ 
      products, addProduct, updateProductStock, deleteProduct,
      orders, updateOrderStatus,
      customers
    }}>
      {children}
    </AdminContext.Provider>
  );
}


export function useAdmin() {
  const context = useContext(AdminContext);
  if (context === undefined) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}
