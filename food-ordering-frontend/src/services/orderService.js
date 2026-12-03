import api from './api';

export const orderService = {
  async createOrder(data) {
    const res = await api.post('/orders', data);
    return res.data;
  },

  async getMyOrders(params = {}) {
    const res = await api.get('/orders', { params });
    return res.data;
  },

  async getOrderById(id) {
    const res = await api.get(`/orders/${id}`);
    return res.data;
  },

  async getOrderStatus(id) {
    const res = await api.get(`/orders/${id}/status`);
    return res.data;
  },

  async cancelOrder(id) {
    const res = await api.post(`/orders/${id}/cancel`);
    return res.data;
  },

  async returnPayment(id) {
    const res = await api.post(`/orders/${id}/return-payment`);
    return res.data;
  },
};
