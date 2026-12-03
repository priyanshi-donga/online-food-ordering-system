import api from './api';

export const foodService = {
  async getFoods(params = {}) {
    const res = await api.get('/foods', { params });
    return res.data;
  },

  async getFoodById(id) {
    const res = await api.get(`/foods/${id}`);
    return res.data;
  },

  async getCategories(includeInactive = false) {
    const res = await api.get('/categories', {
      params: { include_inactive: includeInactive },
    });
    return res.data;
  },

  async getCategoryById(id) {
    const res = await api.get(`/categories/${id}`);
    return res.data;
  },
};
