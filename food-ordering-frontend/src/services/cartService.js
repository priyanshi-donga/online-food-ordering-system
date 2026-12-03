import api from './api';

export const cartService = {
  async getCart() {
    const res = await api.get('/cart');
    return res.data;
  },

  async addItem(foodId, quantity = 1) {
    const res = await api.post('/cart/items', {
      food_id: foodId,
      quantity,
    });
    return res.data;
  },

  async updateQuantity(itemId, quantity) {
    const res = await api.put(`/cart/items/${itemId}`, {
      quantity,
    });
    return res.data;
  },

  async removeItem(itemId) {
    const res = await api.delete(`/cart/items/${itemId}`);
    return res.data;
  },

  async clearCart() {
    const res = await api.delete('/cart');
    return res.data;
  },
};
