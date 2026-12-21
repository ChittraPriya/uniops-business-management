import axios from 'axios';

/**
 * Shared Axios instance pre-configured for the future MERN (Node/Express/MongoDB) backend.
 * Set VITE_API_BASE_URL in your .env file when the backend server is running.
 */
export const API_BASE_URL =
  (import.meta.env && import.meta.env.VITE_API_BASE_URL) || '';

export const isBackendConfigured = Boolean(API_BASE_URL.trim());

const api = axios.create({
  baseURL: API_BASE_URL || '/api',
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = window.localStorage.getItem('uniops_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token expired or unauthorized once connected to real backend auth
      window.localStorage.removeItem('uniops_auth_token');
    }
    return Promise.reject(error);
  }
);

export const ENDPOINTS = {
  auth: {
    login: '/auth/login',
    me: '/auth/me',
    logout: '/auth/logout',
  },
  customers: '/customers',
  products: '/products',
  inventory: '/inventory',
  salesOrders: '/sales-orders',
  invoices: '/invoices',
  dispatch: '/dispatch',
  team: '/team',
  settings: '/settings',
  health: '/health',
};

/**
 * Optional live backend connectivity check triggered explicitly from Settings > API Integration.
 * Never fabricates a "connected" status.
 */
export async function checkBackendHealth(customUrl) {
  const base = (customUrl || API_BASE_URL || '').replace(/\/$/, '');
  if (!base) {
    return {
      ok: false,
      status: null,
      message: 'No API base URL is configured yet. Set VITE_API_BASE_URL to connect your Express API.',
    };
  }
  try {
    const res = await axios.get(`${base}${ENDPOINTS.health}`, { timeout: 5000 });
    return {
      ok: res.status >= 200 && res.status < 300,
      status: res.status,
      message: 'Backend responded successfully.',
    };
  } catch (err) {
    return {
      ok: false,
      status: err.response ? err.response.status : null,
      message: err.message || 'Unable to reach backend endpoint.',
    };
  }
}

export default api;
