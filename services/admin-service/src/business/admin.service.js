const env = require('../config/env');
const { createLogger, AppError, ERROR_CODES } = require('@naveen/shared-utils');

const logger = createLogger('admin-service:business');

class AdminService {
  async fetchInternal(url, options = {}, token) {
    if (!token) {
      throw new AppError('Authentication token missing', 401, ERROR_CODES.UNAUTHORIZED);
    }
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    };

    try {
      const res = await fetch(url, { ...options, headers });
      const data = await res.json();
      if (!res.ok) {
        throw new AppError(
          data.error?.message || 'Upstream service error',
          res.status,
          data.error?.code || ERROR_CODES.BAD_GATEWAY,
          data.error?.details
        );
      }
      return data.data;
    } catch (err) {
      if (err instanceof AppError) throw err;
      logger.warn({ url, err: err.message }, 'Failed to communicate with microservice');
      return null;
    }
  }

  // Single allowed admin email management (forwarded to user-service)
  async getAdminEmail(token) {
    const data = await this.fetchInternal(`${env.USER_SERVICE_URL}/api/v1/admin-config/email`, {}, token);
    if (!data) {
      throw new AppError('Unable to reach user-service to read admin email setting', 503, ERROR_CODES.INTERNAL_ERROR);
    }
    return data;
  }

  async updateAdminEmail(body, token) {
    const data = await this.fetchInternal(`${env.USER_SERVICE_URL}/api/v1/admin-config/email`, {
      method: 'PUT',
      body: JSON.stringify(body)
    }, token);
    if (!data) {
      throw new AppError('Unable to reach user-service to update admin email setting', 503, ERROR_CODES.INTERNAL_ERROR);
    }
    return data;
  }

  async removeAdminEmail(token) {
    const data = await this.fetchInternal(`${env.USER_SERVICE_URL}/api/v1/admin-config/email`, {
      method: 'DELETE'
    }, token);
    if (!data) {
      throw new AppError('Unable to reach user-service to remove admin email setting', 503, ERROR_CODES.INTERNAL_ERROR);
    }
    return data;
  }

  async getDashboardMetrics(token) {
    logger.info('Aggregating dashboard metrics across microservices');

    const [productsData, ordersData, usersData] = await Promise.all([
      this.fetchInternal(`${env.PRODUCT_SERVICE_URL}/api/v1/products?limit=50`, {}, token),
      this.fetchInternal(`${env.ORDER_SERVICE_URL}/api/v1/orders?limit=50`, {}, token),
      this.fetchInternal(`${env.USER_SERVICE_URL}/api/v1/users?limit=50`, {}, token)
    ]);

    const products = productsData?.products || [];
    const orders = ordersData?.orders || [];
    const users = usersData?.users || [];

    const totalRevenue = orders.reduce((sum, ord) => {
      return ord.status !== 'cancelled' ? sum + parseFloat(ord.total_amount || 0) : sum;
    }, 0);

    const pendingOrders = orders.filter(o => o.status === 'pending').length;
    const lowStockProducts = products.filter(p => (p.stock || 0) <= 5);

    return {
      metrics: {
        totalRevenue,
        totalOrders: orders.length,
        pendingOrders,
        totalProducts: productsData?.pagination?.total || products.length,
        lowStockCount: lowStockProducts.length,
        totalCustomers: usersData?.pagination?.total || users.length
      },
      recentOrders: orders.slice(0, 5),
      lowStockAlerts: lowStockProducts.slice(0, 5).map(p => ({
        id: p.id,
        title: p.title,
        category: p.category,
        stock: p.stock
      }))
    };
  }

  // Product Operations
  async listProducts(query, token) {
    const queryString = new URLSearchParams(query).toString();
    const data = await this.fetchInternal(`${env.PRODUCT_SERVICE_URL}/api/v1/products?${queryString}`, {}, token);
    return data || { products: [], pagination: { total: 0 } };
  }

  async createProduct(body, token) {
    return this.fetchInternal(`${env.PRODUCT_SERVICE_URL}/api/v1/products`, {
      method: 'POST',
      body: JSON.stringify(body)
    }, token);
  }

  async updateProduct(id, body, token) {
    return this.fetchInternal(`${env.PRODUCT_SERVICE_URL}/api/v1/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body)
    }, token);
  }

  async deleteProduct(id, token) {
    return this.fetchInternal(`${env.PRODUCT_SERVICE_URL}/api/v1/products/${id}`, {
      method: 'DELETE'
    }, token);
  }

  async updateStock(id, body, token) {
    return this.fetchInternal(`${env.PRODUCT_SERVICE_URL}/api/v1/products/${id}/stock`, {
      method: 'PATCH',
      body: JSON.stringify(body)
    }, token);
  }

  // Order Operations
  async listOrders(query, token) {
    const queryString = new URLSearchParams(query).toString();
    const data = await this.fetchInternal(`${env.ORDER_SERVICE_URL}/api/v1/orders?${queryString}`, {}, token);
    return data || { orders: [], pagination: { total: 0 } };
  }

  async updateOrderStatus(id, body, token) {
    return this.fetchInternal(`${env.ORDER_SERVICE_URL}/api/v1/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body)
    }, token);
  }

  // Customer Operations
  async listUsers(query, token) {
    const queryString = new URLSearchParams(query).toString();
    const data = await this.fetchInternal(`${env.USER_SERVICE_URL}/api/v1/users?${queryString}`, {}, token);
    return data || { users: [], pagination: { total: 0 } };
  }

  async updateUserRole(body, token) {
    return this.fetchInternal(`${env.USER_SERVICE_URL}/api/v1/users/role`, {
      method: 'PATCH',
      body: JSON.stringify(body)
    }, token);
  }

  // Payment Operations
  async listPayments(query, token) {
    const queryString = new URLSearchParams(query).toString();
    const data = await this.fetchInternal(`${env.PAYMENT_SERVICE_URL}/api/v1/payments?${queryString}`, {}, token);
    return data || { payments: [], pagination: { total: 0 } };
  }

  async refundPayment(body, token) {
    return this.fetchInternal(`${env.PAYMENT_SERVICE_URL}/api/v1/payments/refund`, {
      method: 'POST',
      body: JSON.stringify(body)
    }, token);
  }
}

module.exports = new AdminService();
