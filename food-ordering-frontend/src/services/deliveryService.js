import api from './api';

export const deliveryService = {
  async getProfile() {
    const res = await api.get('/delivery/profile');
    return res.data;
  },

  async toggleAvailability(isAvailable) {
    const res = await api.put('/delivery/availability', {
      is_available: isAvailable,
    });
    return res.data;
  },

  async getAssignedOrders() {
    const res = await api.get('/delivery/assigned-orders');
    return res.data;
  },

  async getHistory() {
    const res = await api.get('/delivery/history');
    return res.data;
  },

  async acceptDelivery(id) {
    const res = await api.post(`/delivery/${id}/accept`);
    return res.data;
  },

  async pickUpDelivery(id) {
    const res = await api.post(`/delivery/${id}/pick-up`);
    return res.data;
  },

  async outForDelivery(id) {
    const res = await api.post(`/delivery/${id}/out-for-delivery`);
    return res.data;
  },

  async markDelivered(id) {
    const res = await api.post(`/delivery/${id}/delivered`);
    return res.data;
  },
};
