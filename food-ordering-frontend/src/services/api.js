import axios from 'axios';

const API_BASE_URL = '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor: Attach JWT token from localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Extract errors and handle 401/403
api.interceptors.response.use(
  (response) => response,
  (error) => {
    let message = 'An unexpected error occurred. Please try again.';

    if (error.response) {
      const { status, data } = error.response;

      // Handle 401 Unauthorized
      if (status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        // Let the application state update via event or re-render
        window.dispatchEvent(new Event('auth:unauthorized'));
        message = data?.detail || 'Session expired. Please log in again.';
      } else if (status === 403) {
        message = data?.detail || 'Access forbidden: You do not have permission for this action.';
      } else if (status === 422) {
        // FastAPI validation errors (e.g. array of errors or custom detail)
        if (Array.isArray(data?.detail)) {
          message = data.detail.map((err) => `${err.loc?.slice(-1)[0] || 'Field'}: ${err.msg}`).join(', ');
        } else if (data?.errors && Array.isArray(data.errors)) {
          message = data.errors.map((err) => `${err.field}: ${err.message}`).join(', ');
        } else {
          message = data?.detail || 'Validation error. Please check your input.';
        }
      } else if (data?.detail) {
        message = data.detail;
      } else if (data?.message) {
        message = data.message;
      }
    } else if (error.request) {
      message = 'Cannot connect to backend server. Please verify the FastAPI backend is running on port 8000.';
    }

    error.friendlyMessage = message;
    return Promise.reject(error);
  }
);

export default api;
