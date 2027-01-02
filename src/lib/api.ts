/**
 * Unified Microservices API Client for Naveen Lehenga, Suit and Sarees
 * Communicates with independent backend microservices with automatic fallback.
 */

import type { PaymentQr } from "./paymentQr";

const API_CONFIG = {
  USER_SERVICE: (process.env.NEXT_PUBLIC_USER_SERVICE_URL || 'http://localhost:5001').replace(/\/+$/, ''),
  PRODUCT_SERVICE: process.env.NEXT_PUBLIC_PRODUCT_SERVICE_URL || 'http://localhost:5002',
  ORDER_SERVICE: (process.env.NEXT_PUBLIC_ORDER_SERVICE_URL || 'http://localhost:5003').replace(/\/+$/, ''),
  PAYMENT_SERVICE: process.env.NEXT_PUBLIC_PAYMENT_SERVICE_URL || 'http://localhost:5004',
  ADMIN_SERVICE: process.env.NEXT_PUBLIC_ADMIN_SERVICE_URL || 'http://localhost:5005'
};

function getAuthHeader(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('naveen_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function fetchJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...(options.headers || {})
  };

  const res = await fetch(url, { ...options, headers });
  const data = await res.json();

  if (!res.ok || data.success === false) {
    let errMsg = data.error?.message || data.message || 'API request failed';
    const details = data.error?.details || data.details;
    if (Array.isArray(details) && details.length > 0) {
      const formatted = details
        .map((d: any) => (d.field ? `${d.field}: ${d.message}` : d.message || JSON.stringify(d)))
        .join(', ');
      errMsg += ` (${formatted})`;
    }
    throw new ApiError(errMsg, res.status, data.error?.code);
  }

  return data.data !== undefined ? data.data : data;
}

// 1. User & Authentication API
export const userApi = {
  sendOtp: async (phone: string) => {
    return fetchJson<{ message: string; devOtp?: string }>(
      `${API_CONFIG.USER_SERVICE}/api/v1/auth/otp/send`,
      {
        method: 'POST',
        body: JSON.stringify({ phone })
      }
    );
  },

  verifyOtp: async (phone: string, token: string) => {
    const data = await fetchJson<{ user: any; token: string }>(
      `${API_CONFIG.USER_SERVICE}/api/v1/auth/otp/verify`,
      {
        method: 'POST',
        body: JSON.stringify({ phone, token })
      }
    );
    if (typeof window !== 'undefined' && data.token) {
      localStorage.setItem('naveen_token', data.token);
    }
    return data;
  },

  googleAuth: async (payload: { accessToken: string; phone?: string; name?: string }) => {
    const data = await fetchJson<{ user: any; token: string; isNewUser: boolean; needsPhone: boolean; isAdmin?: boolean }>(
      `${API_CONFIG.USER_SERVICE}/api/v1/auth/google`,
      {
        method: 'POST',
        body: JSON.stringify(payload)
      }
    );
    if (typeof window !== 'undefined' && data.token) {
      localStorage.setItem('naveen_token', data.token);
    }
    return data;
  },

  getMe: async () => {
    return fetchJson<{ user: any }>(`${API_CONFIG.USER_SERVICE}/api/v1/auth/me`);
  },

  updateProfile: async (updates: any) => {
    return fetchJson<{ user: any }>(`${API_CONFIG.USER_SERVICE}/api/v1/users/profile`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }
};

// 2. Product Catalog API
export const productApi = {
  getProducts: async (params: {
    category?: string;
    subcategory?: string;
    page?: number;
    limit?: number;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, String(val));
      }
    });

    return fetchJson<{
      products: any[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`${API_CONFIG.PRODUCT_SERVICE}/api/v1/products?${query.toString()}`);
  },

  getProductById: async (id: string) => {
    return fetchJson<{ product: any }>(`${API_CONFIG.PRODUCT_SERVICE}/api/v1/products/${id}`);
  },

  getFeatured: async (limit: number = 8) => {
    return fetchJson<{ products: any[] }>(`${API_CONFIG.PRODUCT_SERVICE}/api/v1/products/featured?limit=${limit}`);
  },

  getRelated: async (id: string, limit: number = 4) => {
    return fetchJson<{ products: any[] }>(`${API_CONFIG.PRODUCT_SERVICE}/api/v1/products/${id}/related?limit=${limit}`);
  }
};

// 3. Order Placement & Tracking API
export const orderApi = {
  createOrder: async (orderPayload: {
    items: any[];
    shippingAddress: any;
    paymentMethod: 'cod' | 'online';
    customerNotes?: string;
  }) => {
    return fetchJson<{ order: any }>(`${API_CONFIG.ORDER_SERVICE}/api/v1/orders`, {
      method: 'POST',
      body: JSON.stringify(orderPayload)
    });
  },

  getMyOrders: async (page: number = 1, limit: number = 10) => {
    return fetchJson<{
      orders: any[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`${API_CONFIG.ORDER_SERVICE}/api/v1/orders/me?page=${page}&limit=${limit}`);
  },

  getOrderById: async (id: string) => {
    return fetchJson<{ order: any }>(`${API_CONFIG.ORDER_SERVICE}/api/v1/orders/${id}`);
  },

  cancelOrder: async (id: string) => {
    return fetchJson<{ order: any }>(`${API_CONFIG.ORDER_SERVICE}/api/v1/orders/${id}/cancel`, {
      method: 'POST'
    });
  }
};

// 4. Payment API
export const paymentQrApi = {
  get: () => fetchJson<{ qr: PaymentQr | null }>(`${API_CONFIG.USER_SERVICE}/api/v1/payment-qr`, { cache: 'no-store' }),
  preview: (imageUrl: string) => fetchJson<{ qr: PaymentQr }>(`${API_CONFIG.USER_SERVICE}/api/v1/payment-qr/preview`, {
    method: 'POST',
    body: JSON.stringify({ imageUrl }),
  }),
  replace: (imageUrl: string) => fetchJson<{ qr: PaymentQr }>(`${API_CONFIG.USER_SERVICE}/api/v1/payment-qr`, {
    method: 'PUT',
    body: JSON.stringify({ imageUrl }),
  }),
};

export const paymentApi = {
  createSession: async (sessionPayload: {
    orderId: string;
    amount: number;
    method?: 'online' | 'cod';
  }) => {
    return fetchJson<any>(`${API_CONFIG.PAYMENT_SERVICE}/api/v1/payments/create-session`, {
      method: 'POST',
      body: JSON.stringify(sessionPayload)
    });
  },

  verifyPayment: async (verificationPayload: {
    orderId: string;
    gatewayOrderId: string;
    gatewayPaymentId: string;
    signature?: string;
  }) => {
    return fetchJson<{ payment: any; verified: boolean }>(
      `${API_CONFIG.PAYMENT_SERVICE}/api/v1/payments/verify`,
      {
        method: 'POST',
        body: JSON.stringify(verificationPayload)
      }
    );
  }
};

export type AdminCustomerRecord = {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  addresses?: { addressLine1?: string; city?: string; state?: string }[];
};

type AdminCustomerSession = {
  authorized: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    avatar?: string;
    role: string;
  };
  users: AdminCustomerRecord[];
};

let pendingAdminCustomers: { token: string; request: Promise<AdminCustomerSession> } | undefined;

// 5. Admin BFF API
export const adminApi = {
  getCustomerSession: () => {
    const auth = getAuthHeader();
    const token = auth.Authorization;
    if (!token) return Promise.reject(new ApiError("Authentication required.", 401));
    if (pendingAdminCustomers?.token === token) return pendingAdminCustomers.request;

    const request = fetchJson<AdminCustomerSession>("/api/admin/customers", {
      headers: auth,
      cache: "no-store",
    }).finally(() => {
      if (pendingAdminCustomers?.request === request) pendingAdminCustomers = undefined;
    });
    pendingAdminCustomers = { token, request };
    return request;
  },

  verifyAdmin: async () => {
    return fetchJson<{
      authorized: boolean;
      user: {
        id: string;
        name: string;
        email: string;
        phone?: string;
        avatar?: string;
        role: string;
        isAdmin: boolean;
        allowedEmail: string;
      };
    }>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/auth/verify`);
  },

  getAdminEmail: async () => {
    return fetchJson<{
      allowedEmail: string | null;
      updatedBy?: string;
      updatedAt?: string;
    }>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/settings/admin-email`);
  },

  updateAdminEmail: async (email: string) => {
    return fetchJson<{
      allowedEmail: string;
      previousEmail: string | null;
      updatedAt?: string;
      selfChanged: boolean;
    }>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/settings/admin-email`, {
      method: 'PUT',
      body: JSON.stringify({ email })
    });
  },

  removeAdminEmail: async () => {
    return fetchJson<{
      allowedEmail: null;
      previousEmail: string | null;
      updatedAt?: string;
    }>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/settings/admin-email`, {
      method: 'DELETE'
    });
  },

  getDashboard: async () => {
    return fetchJson<any>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/dashboard`);
  },

  getProducts: async (params: any = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchJson<any>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/products?${query}`);
  },

  getOrders: async (params: any = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchJson<any>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/orders?${query}`);
  },

  getUsers: async (params: any = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchJson<any>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/users?${query}`);
  },

  createProduct: async (productData: any) => {
    return fetchJson<any>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/products`, {
      method: 'POST',
      body: JSON.stringify(productData)
    });
  },

  updateProduct: async (id: string, productData: any) => {
    return fetchJson<any>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productData)
    });
  },

  deleteProduct: async (id: string) => {
    return fetchJson<any>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/products/${id}`, {
      method: 'DELETE'
    });
  },

  updateStock: async (id: string, newStock: number) => {
    return fetchJson<any>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/products/${id}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ quantityChange: newStock })
    });
  },

  updateOrderStatus: async (id: string, status: string) => {
    const cleanId = encodeURIComponent(String(id || '').replace(/^#/, '').trim());
    if (!cleanId) {
      console.warn('Cannot update order status: missing order id');
      return { success: false, message: 'Missing order id' };
    }
    return fetchJson<any>(`${API_CONFIG.ADMIN_SERVICE}/api/v1/admin/orders/${cleanId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ id: cleanId, status: status.toLowerCase() })
    });
  }
};
