import axios from 'axios';

// Create axios instance with default configuration
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://crms-project-production.up.railway.app/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for adding JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for handling errors
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Don't transform errors for cancelled requests
    if (error.code === 'ECONNABORTED') {
      return Promise.reject(error);
    }

    // Transform error to be more user-friendly
    const transformedError = {
      ...error,
      name: error.name || 'ApiError',
      message:
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.message ||
        'Network Error',
      status: error.response?.status || error.status || 500,
      isNetworkError: error.code === 'NETWORK_ERROR',
      isTimeout: error.code === 'TIMEOUT',
    };

    return Promise.reject(transformedError);
  }
);

export default apiClient;
