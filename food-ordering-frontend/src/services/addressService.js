import api from './api';

export const addressService = {
  async getAddresses() {
    const res = await api.get('/addresses');
    return res.data;
  },

  async createAddress(data) {
    const res = await api.post('/addresses', data);
    return res.data;
  },

  async getAddressById(id) {
    const res = await api.get(`/addresses/${id}`);
    return res.data;
  },

  async updateAddress(id, data) {
    const res = await api.put(`/addresses/${id}`, data);
    return res.data;
  },

  async deleteAddress(id) {
    const res = await api.delete(`/addresses/${id}`);
    return res.data;
  },

  async setDefaultAddress(id) {
    const res = await api.put(`/addresses/${id}/default`);
    return res.data;
  },
};
