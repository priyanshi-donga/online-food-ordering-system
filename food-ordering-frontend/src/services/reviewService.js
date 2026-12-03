import api from './api';

export const reviewService = {
  async createReview(data) {
    const res = await api.post('/reviews', data);
    return res.data;
  },

  async getFoodReviews(foodId) {
    const res = await api.get(`/reviews/food/${foodId}`);
    return res.data;
  },

  async getMyReviews() {
    const res = await api.get('/reviews/my');
    return res.data;
  },

  async updateReview(id, data) {
    const res = await api.put(`/reviews/${id}`, data);
    return res.data;
  },

  async deleteReview(id) {
    const res = await api.delete(`/reviews/${id}`);
    return res.data;
  },
};
