"use client";

import { createContext, useContext, useState, ReactNode, useEffect, useCallback, useMemo, useRef } from "react";
import { usePathname } from "next/navigation";
import { adminApi } from "@/lib/api";

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: string;
  image: string;
  images?: string[];
  mrp?: number;
  description?: string;
  fabric?: string;
};

type OrderItem = {
  id?: string;
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  size?: string;
  color?: string;
  blouseOption?: string;
  image?: string;
  category?: string;
};

export type Order = {
  id: string;
  customer: string;
  product: string;
  amount: number;
  status: string;
  date: string;
  timestamp?: number;
  phone?: string;
  email?: string;
  address?: string;
  paymentMethod?: string;
  items?: OrderItem[];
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

type Resource = "products" | "orders" | "customers";
type LoadStatus = "loading" | "ready" | "error";

const REFRESH_INTERVAL_MS = 30_000;

type AdminContextType = {
  products: Product[];
  addProduct: (product: Product) => Promise<void>;
  updateProductStock: (id: string, newStock: number) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  orders: Order[];
  addOrder: (order: Order) => Promise<void>;
  updateOrderStatus: (id: string, newStatus: string) => Promise<void>;
  customers: Customer[];
  addCustomer: (customer: Customer) => Promise<void>;
  loadStatus: Record<Resource, LoadStatus>;
};

const AdminContext = createContext<AdminContextType | undefined>(undefined);

function mapBackendProduct(p: any): Product {
  const img = p.images?.[0]?.url || p.images?.[0] || p.image || "/hero.jpg";
  const stock = typeof p.stock === "number" ? p.stock : 0;
  const status = stock === 0 ? "Out of Stock" : stock <= 5 ? "Low Stock" : "In Stock";
  return {
    id: p.id || p._id,
    name: p.title || p.name || "Untitled Product",
    category: p.category ? p.category.charAt(0).toUpperCase() + p.category.slice(1) : "Sarees",
    price: Number(p.price) || 0,
    mrp: p.mrp ? Number(p.mrp) : undefined,
    stock,
    status,
    image: img,
    description: p.description || ""
  };
}

function mapBackendOrder(o: any): Order {
  const addr = typeof o.shipping_address === "object" && o.shipping_address !== null
    ? Object.values(o.shipping_address).filter(Boolean).join(", ")
    : String(o.shipping_address || o.address || "");

  const firstItem = o.items?.[0];
  const productName = firstItem?.title || firstItem?.name || o.product || "Ordered Item";
  const moreCount = (o.items?.length || 1) - 1;
  const productDisplay = moreCount > 0 ? `${productName} +${moreCount} more` : productName;

  let createdDate = "";
  let orderTimestamp = 0;

  const rawDate = o.created_at || o.createdAt || o.date;
  if (rawDate) {
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) {
      orderTimestamp = d.getTime();
      createdDate = d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      });
    } else {
      createdDate = String(rawDate);
      orderTimestamp = o.timestamp || 0;
    }
  } else {
    const now = new Date();
    orderTimestamp = now.getTime();
    createdDate = now.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  }

  const rawStatus = o.status || "Pending";
  const status = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase();

  return {
    id: String(o.order_number || o.id || '').replace(/^#/, '').trim(),
    customer: o.customer_name || o.customer || "Guest Customer",
    product: productDisplay,
    amount: parseFloat(o.total_amount || o.amount || 0),
    status,
    date: createdDate,
    timestamp: o.timestamp || orderTimestamp,
    phone: o.customer_phone || o.phone || "",
    email: o.customer_email || o.email || "",
    address: addr,
    paymentMethod: (o.payment_method || o.paymentMethod || "COD").toUpperCase(),
    items: (o.items || []).map((it: any) => ({
      id: it.id || it.product_id,
      productId: it.product_id || it.productId,
      name: it.title || it.name || "Item",
      price: parseFloat(it.price || 0),
      quantity: Number(it.quantity) || 1,
      size: it.size,
      color: it.color,
      blouseOption: it.blouse_option || it.blouseOption,
      image: it.image_url || it.image || "",
      category: it.category || ""
    }))
  };
}

function mergeOrderItemImages(localItems: OrderItem[] | undefined, savedItems: OrderItem[] | undefined) {
  if (!Array.isArray(localItems) || localItems.length === 0) return savedItems;
  const savedByProduct = new Map(
    savedItems?.filter(item => (item.productId ?? item.id) != null)
      .map(item => [String(item.productId ?? item.id), item]),
  );
  return localItems.map(item => {
    const saved = savedByProduct.get(String(item.productId ?? item.id));
    return {
      ...item,
      productId: saved?.productId || item.productId,
      image: item.image || saved?.image,
    };
  });
}

function mapBackendCustomer(u: BackendCustomer, ordersList: Order[]): Customer {
  const cleanPhone = (u.phone || "").replace(/^\+/, "");
  const userOrders = ordersList.filter(o => 
    (o.phone && o.phone.replace(/^\+/, "").includes(cleanPhone)) ||
    (u.name && o.customer.toLowerCase().includes(u.name.toLowerCase()))
  );
  const totalSpent = userOrders.reduce((sum, o) => sum + o.amount, 0);
  const primaryAddr = u.addresses?.[0]
    ? `${u.addresses[0].addressLine1 || ""}, ${u.addresses[0].city || ""}, ${u.addresses[0].state || ""}`.replace(/^,\s*|,\s*$/g, "")
    : (u.address || "Jaipur, India");

  return {
    id: u.id || u._id || `C-${u.phone?.slice(-4) || "000"}`,
    name: u.name || "Customer",
    email: u.email || `${cleanPhone || "customer"}@example.com`,
    phone: u.phone ? (u.phone.startsWith("+") ? u.phone : `+${u.phone}`) : "",
    address: primaryAddr,
    orders: userOrders.length,
    spent: totalSpent,
    lastOrder: userOrders[0]?.date || "Recent"
  };
}

function mergeStoredOrders(backendOrders: Order[]) {
  const loadedOrders = [...backendOrders];
  // Older browser-local admin orders may only have photos in the checkout copy.
  const checkoutItemsByOrder = new Map<string, OrderItem[]>();
  try {
    const checkoutOrders = JSON.parse(localStorage.getItem("user_orders") || "[]") as Pick<Order, "id" | "items">[];
    for (const order of checkoutOrders) {
      if (order.id && Array.isArray(order.items)) {
        checkoutItemsByOrder.set(String(order.id).replace(/^#/, '').trim(), order.items);
      }
    }
  } catch {}

  // Also merge any offline/local fallback orders from localStorage
  try {
    const localOrders = JSON.parse(localStorage.getItem("admin_orders") || "[]");
    localOrders.forEach((lo: any) => {
      const cleanLoId = String(lo.id || '').replace(/^#/, '').trim();
      if (cleanLoId) {
        const localItems = mergeOrderItemImages(lo.items, checkoutItemsByOrder.get(cleanLoId));
        const existingIdx = loadedOrders.findIndex(o => o.id === cleanLoId);
        if (existingIdx >= 0) {
          const existingOrder = loadedOrders[existingIdx];
          const hasTimeInLo = lo.date && lo.date.includes(":");
          const dateToUse = hasTimeInLo ? lo.date : (existingOrder.date || lo.date);
          const tsToUse = lo.timestamp || existingOrder.timestamp || (lo.date ? new Date(lo.date).getTime() : Date.now());

          loadedOrders[existingIdx] = {
            ...existingOrder,
            ...lo,
            id: cleanLoId,
            items: mergeOrderItemImages(localItems, existingOrder.items),
            status: lo.status || existingOrder.status,
            timestamp: tsToUse,
            date: dateToUse
          };
        } else {
          let ts = lo.timestamp;
        const dateStr = lo.date;
          if (!ts && dateStr) {
            const parsed = new Date(dateStr).getTime();
            if (!isNaN(parsed)) ts = parsed;
          }
          if (!ts) ts = Date.now();

          loadedOrders.push({
            ...lo,
            id: cleanLoId,
            items: localItems,
            timestamp: ts,
            date: dateStr || new Date(ts).toLocaleString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              hour12: true
            })
          });
        }
      }
    });
  } catch {}

  // SORT ORDERS: Newest orders first (highest timestamp at index 0)
  loadedOrders.sort((a, b) => {
    const tA = Number(a.timestamp) || (a.date ? new Date(a.date).getTime() : 0);
    const tB = Number(b.timestamp) || (b.date ? new Date(b.date).getTime() : 0);
    return tB - tA;
  });
  return loadedOrders;
}

type BackendCustomer = {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  addresses?: { addressLine1?: string; city?: string; state?: string }[];
};

export function AdminProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin/login") return <>{children}</>;
  return <AdminDataProvider pathname={pathname}>{children}</AdminDataProvider>;
}

function AdminDataProvider({ children, pathname }: { children: ReactNode; pathname: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<BackendCustomer[]>([]);
  const [addedCustomers, setAddedCustomers] = useState<Customer[]>([]);
  const [loadStatus, setLoadStatus] = useState<Record<Resource, LoadStatus>>({
    products: "loading",
    orders: "loading",
    customers: "loading",
  });
  const inFlight = useRef<Partial<Record<Resource, Promise<void>>>>({});
  const lastLoaded = useRef<Partial<Record<Resource, number>>>({});

  const loadResource = useCallback((resource: Resource, load: (isCurrent: () => boolean) => Promise<void>, force = false) => {
    const token = localStorage.getItem("naveen_token");
    if (!token) return Promise.resolve();
    const running = inFlight.current[resource];
    if (running) return running;
    if (!force && Date.now() - (lastLoaded.current[resource] ?? 0) < REFRESH_INTERVAL_MS) {
      return Promise.resolve();
    }
    setLoadStatus(previous => previous[resource] === "error"
      ? { ...previous, [resource]: "loading" }
      : previous);
    const isCurrent = () => inFlight.current[resource] === request
      && localStorage.getItem("naveen_token") === token;
    const request = load(isCurrent).then(() => {
      if (!isCurrent()) return;
      lastLoaded.current[resource] = Date.now();
      setLoadStatus(previous => ({ ...previous, [resource]: "ready" }));
    }).catch((error: unknown) => {
      if (!isCurrent()) return;
      console.error(`Failed to load admin ${resource}:`, error);
      setLoadStatus(previous => ({ ...previous, [resource]: "error" }));
    }).finally(() => {
      if (inFlight.current[resource] === request) delete inFlight.current[resource];
    });
    inFlight.current[resource] = request;
    return request;
  }, []);

  const loadProducts = useCallback((force = false) => loadResource("products", async isCurrent => {
    const data = await adminApi.getProducts({ limit: 50 });
    if (isCurrent()) setProducts(data.products.map(mapBackendProduct));
  }, force), [loadResource]);

  const loadOrders = useCallback((force = false) => loadResource("orders", async isCurrent => {
    if (!lastLoaded.current.orders) setOrders(previous => mergeStoredOrders(previous));
    const data = await adminApi.getOrders({ limit: 50 });
    if (isCurrent()) setOrders(mergeStoredOrders(data.orders.map(mapBackendOrder)));
  }, force), [loadResource]);

  const loadCustomers = useCallback(() => loadResource("customers", async isCurrent => {
    const data = await adminApi.getUsers({ limit: 50 });
    if (!isCurrent()) return;
    setUsers(data.users);
    setAddedCustomers([]);
  }), [loadResource]);

  const customers = useMemo(() => [
    ...addedCustomers,
    ...users.map(user => mapBackendCustomer(user, orders))
      .filter(customer => !addedCustomers.some(added => added.phone === customer.phone)),
  ], [users, orders, addedCustomers]);

  useEffect(() => {
    void loadProducts();
    void loadOrders();
    void loadCustomers();
  }, [pathname, loadProducts, loadOrders, loadCustomers]);

  useEffect(() => {
    const handleOrderSync = () => {
      if (!localStorage.getItem("naveen_token")) return;
      setOrders(previous => mergeStoredOrders(previous));
      void loadOrders(true);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === "admin_orders") handleOrderSync();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("naveen_order_updated", handleOrderSync);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("naveen_order_updated", handleOrderSync);
    };
  }, [loadOrders]);

  const addProduct = async (product: Product) => {
    // Optimistic update
    setProducts(prev => [product, ...prev]);
    try {
      let catKey = (product.category || 'sarees').toLowerCase().trim().replace(/\s+/g, '-');
      let subcategory: string | undefined = undefined;

      if (catKey === 'bride-lehenga') {
        catKey = 'wedding';
        subcategory = 'bride-lehenga';
      } else if (catKey === 'groom-sherwani' || catKey === 'sherwani') {
        catKey = 'wedding';
        subcategory = 'groom-sherwani';
      } else if (catKey === 'fulkaris') {
        catKey = 'fulkari';
      }

      const rawImgs = (product.images && product.images.length > 0)
        ? product.images
        : [product.image || '/hero.jpg'];

      const allImgs = rawImgs.map((imgUrl, i) => ({
        url: imgUrl || '/hero.jpg',
        publicId: `${product.id || 'prod_' + Date.now()}_${i}`,
        isPrimary: i === 0,
      }));

      const desc = (product.description && product.description.trim().length >= 10)
        ? product.description.trim()
        : `Luxury handcrafted ${product.name || 'ethnic wear'} from our exclusive collection.`;

      const numPrice = Number(product.price) || 2999;
      const numMrp = Number(product.mrp) || numPrice;

      await adminApi.createProduct({
        title: product.name || 'Ethnic Wear',
        description: desc,
        category: catKey,
        subcategory,
        price: numPrice,
        mrp: numMrp,
        stock: product.stock !== undefined ? Number(product.stock) : 10,
        images: allImgs,
        fabric: product.fabric || undefined,
      });

      await inFlight.current.products;
      await loadProducts(true);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('naveen_products_updated'));
      }
    } catch (err: any) {
      console.error("Error creating product on backend:", err);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('naveen_products_updated'));
      }
    }
  };

  const updateProductStock = async (id: string, newStock: number) => {
    setProducts(prev =>
      prev.map(p => {
        if (p.id === id) {
          const status = newStock === 0 ? "Out of Stock" : newStock <= 5 ? "Low Stock" : "In Stock";
          return { ...p, stock: newStock, status };
        }
        return p;
      })
    );
    try {
      await adminApi.updateStock(id, newStock);
    } catch (err: any) {
      console.error("Error updating stock on backend:", err);
    }
  };

  const deleteProduct = async (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    try {
      await adminApi.deleteProduct(id);
    } catch (err: any) {
      console.error("Error deleting product on backend:", err);
    }
  };

  const updateOrderStatus = async (id: string, newStatus: string) => {
    const cleanId = String(id || '').replace(/^#/, '').trim();
    if (!cleanId) return;

    const formattedStatus = newStatus.charAt(0).toUpperCase() + newStatus.slice(1).toLowerCase();

    // 1. Update React state in AdminContext
    setOrders(prev =>
      prev.map(o => {
        const oId = String(o.id || '').replace(/^#/, '').trim();
        return (oId === cleanId || o.id === id) ? { ...o, status: formattedStatus } : o;
      })
    );

    // 2. Update admin_orders in localStorage
    try {
      const localOrders = JSON.parse(localStorage.getItem("admin_orders") || "[]");
      const updatedLocal = localOrders.map((o: any) => {
        const oId = String(o.id || '').replace(/^#/, '').trim();
        return (oId === cleanId || o.id === id) ? { ...o, id: cleanId, status: formattedStatus } : o;
      });
      localStorage.setItem("admin_orders", JSON.stringify(updatedLocal));
    } catch (e) {}

    // 3. Update user_orders in localStorage so user profile reflects status immediately
    try {
      const userOrders = JSON.parse(localStorage.getItem("user_orders") || "[]");
      const updatedUserOrders = userOrders.map((o: any) => {
        const oId = String(o.id || '').replace(/^#/, '').trim();
        return (oId === cleanId || o.id === id) ? { ...o, status: formattedStatus } : o;
      });
      localStorage.setItem("user_orders", JSON.stringify(updatedUserOrders));
    } catch (e) {}

    // 4. Update naveen_active_order in storage if active
    try {
      if (typeof window !== 'undefined') {
        [sessionStorage, localStorage].forEach(store => {
          const activeStr = store.getItem("naveen_active_order");
          if (activeStr) {
            const parsed = JSON.parse(activeStr);
            const pId = String(parsed?.id || '').replace(/^#/, '').trim();
            if (pId === cleanId || parsed?.id === id) {
              parsed.status = formattedStatus;
              store.setItem("naveen_active_order", JSON.stringify(parsed));
            }
          }
        });
      }
    } catch (e) {}

    // Update the database before the order refresh can read its status.
    try {
      await adminApi.updateOrderStatus(cleanId, newStatus.toLowerCase());
    } catch (err) {
      console.error("Error updating order status on backend:", err);
    }

    // Notify open tabs and Profile component listeners.
    try {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new CustomEvent('naveen_order_updated', {
          detail: { orderId: cleanId, status: formattedStatus }
        }));
      }
    } catch (e) {}
  };

  const addOrder = async (order: Order) => {
    setOrders(prev => [order, ...prev.filter(o => o.id !== order.id)]);
  };

  const addCustomer = async (customer: Customer) => {
    setAddedCustomers(prev => [customer, ...prev.filter(c => c.phone !== customer.phone)]);
  };

  return (
    <AdminContext.Provider
      value={{
        products,
        addProduct,
        updateProductStock,
        deleteProduct,
        orders,
        addOrder,
        updateOrderStatus,
        customers,
        addCustomer,
        loadStatus
      }}
    >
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
