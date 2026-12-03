import api from './api';

export const adminService = {
  async getDashboardStats() {
    const res = await api.get('/admin/dashboard');
    return res.data;
  },

  async getUsers(params = {}) {
    const res = await api.get('/admin/users', { params });
    return res.data;
  },

  async getUserById(id) {
    const res = await api.get(`/admin/users/${id}`);
    return res.data;
  },

  async updateUserStatus(id, isActive) {
    const res = await api.put(`/admin/users/${id}/status`, { is_active: isActive });
    return res.data;
  },

  async updateUserAvailability(id, isAvailable) {
    const res = await api.put(`/admin/users/${id}/availability`, { is_available: isAvailable });
    return res.data;
  },

  async updateUserRole(id, role) {
    const res = await api.put(`/admin/users/${id}/role`, { role });
    return res.data;
  },

  async createUser(data) {
    const res = await api.post('/admin/users', data);
    return res.data;
  },

  async manualAssignDelivery(orderId, deliveryBoyId) {
    const res = await api.post(`/admin/orders/${orderId}/assign-delivery`, {
      delivery_boy_id: Number(deliveryBoyId),
    });
    return res.data;
  },

  async getAllReviews() {
    const res = await api.get('/admin/reviews');
    return res.data;
  },

  async getOrders(params = {}) {
    const res = await api.get('/admin/orders', { params });
    return res.data;
  },

  async getOrderById(id) {
    const res = await api.get(`/admin/orders/${id}`);
    return res.data;
  },

  async updateOrderStatus(id, status) {
    const res = await api.put(`/admin/orders/${id}/status`, { status });
    return res.data;
  },

  async cancelOrder(id) {
    const res = await api.post(`/admin/orders/${id}/cancel`);
    return res.data;
  },

  async returnPayment(id) {
    const res = await api.post(`/admin/orders/${id}/return-payment`);
    return res.data;
  },

  async getPendingAssignments() {
    const res = await api.get('/admin/delivery/pending-assignments');
    return res.data;
  },

  async retryAllAssignments() {
    const res = await api.post('/admin/delivery/retry-assignments');
    return res.data;
  },

  async retryOrderAssignment(orderId) {
    const res = await api.post(`/admin/delivery/retry/${orderId}`);
    return res.data;
  },

  // Menu Admin mutations
  async createCategory(data) {
    const res = await api.post('/categories', data);
    return res.data;
  },

  async updateCategory(id, data) {
    const res = await api.put(`/categories/${id}`, data);
    return res.data;
  },

  async deleteCategory(id) {
    const res = await api.delete(`/categories/${id}`);
    return res.data;
  },

  async createFood(data) {
    const res = await api.post('/foods', data);
    return res.data;
  },

  async updateFood(id, data) {
    const res = await api.put(`/foods/${id}`, data);
    return res.data;
  },

  async deleteFood(id) {
    const res = await api.delete(`/foods/${id}`);
    return res.data;
  },
};
