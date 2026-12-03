import api from './api';

export const paymentService = {
  async getPaymentDetails(orderId) {
    const res = await api.get(`/payments/${orderId}`);
    return res.data;
  },

  async initiatePayment(orderId, method = 'COD') {
    const res = await api.post(`/payments/${orderId}/initiate`, null, {
      params: { method },
    });
    return res.data;
  },

  async markCodCollected(orderId) {
    const res = await api.post(`/payments/${orderId}/cod-collect`);
    return res.data;
  },
};
