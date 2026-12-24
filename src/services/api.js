import axios from 'axios';

export const API_BASE_URL =
  (import.meta.env && import.meta.env.VITE_API_BASE_URL) || '';

export const isBackendConfigured = Boolean(API_BASE_URL.trim());

const TOKEN_KEY = 'uniops_auth_token';
const USER_KEY = 'uniops_auth_user';
const STORAGE_MODE_KEY = 'uniops_auth_storage';
const ORG_KEY = 'uniops_active_org_id';

function getStore() {
  const mode = window.localStorage.getItem(STORAGE_MODE_KEY) || 'local';
  return mode === 'session' ? window.sessionStorage : window.localStorage;
}

export const tokenStorage = {
  get() {
    return window.localStorage.getItem(TOKEN_KEY) || window.sessionStorage.getItem(TOKEN_KEY);
  },
  set(token, remember = true) {
    this.clear();
    const store = remember ? window.localStorage : window.sessionStorage;
    window.localStorage.setItem(STORAGE_MODE_KEY, remember ? 'local' : 'session');
    if (token) store.setItem(TOKEN_KEY, token);
  },
  clear() {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(USER_KEY);
    window.localStorage.removeItem('uniops_signed_out');
    window.localStorage.removeItem('uniops_preview_user');
  },
  getCachedUser() {
    const raw = window.localStorage.getItem(USER_KEY) || window.sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  setCachedUser(user) {
    if (!user) return;
    const store = getStore();
    store.setItem(USER_KEY, JSON.stringify(user));
  },
};

export const orgContext = {
  get() {
    return window.localStorage.getItem(ORG_KEY) || '';
  },
  set(id) {
    if (id) window.localStorage.setItem(ORG_KEY, id);
    else window.localStorage.removeItem(ORG_KEY);
  },
  clear() {
    window.localStorage.removeItem(ORG_KEY);
  },
};

const api = axios.create({
  baseURL: (API_BASE_URL || '').replace(/\/$/, ''),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler = null;
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

api.interceptors.request.use(
  (config) => {
    const token = tokenStorage.get();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    const orgId = orgContext.get();
    if (orgId) {
      config.headers = config.headers || {};
      config.headers['x-organization-id'] = orgId;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.error?.code;
    if (status === 401) {
      const hadToken = Boolean(tokenStorage.get());
      tokenStorage.clear();
      if (hadToken && typeof unauthorizedHandler === 'function') {
        unauthorizedHandler({ status, code, message: getApiErrorMessage(error) });
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  if (typeof data?.error?.message === 'string' && data.error.message.trim()) return data.error.message;
  const details = data?.error?.details;
  if (Array.isArray(details) && details.length) {
    const first = details[0];
    if (typeof first === 'string') return first;
    if (first?.message) return first.message;
  }
  if (error?.code === 'ECONNABORTED') return 'Request timed out. Please check the server and try again.';
  if (error?.message === 'Network Error') return 'Unable to reach the server. Check that the backend is running.';
  if (typeof error?.message === 'string' && error.message.trim()) return error.message;
  return fallback;
}

export const ENDPOINTS = {
  auth: {
    setup: '/auth/setup',
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
    logout: '/auth/logout',
  },
  organizations: '/organizations',
  users: '/users',
  customers: '/customers',
  products: '/products',
  suppliers: '/suppliers',
  inventory: '/inventory',
  orders: '/orders',
  invoices: '/invoices',
  shipments: '/shipments',
  dashboard: '/dashboard',
  auditLogs: '/audit-logs',
  health: '/health',
};

export async function checkBackendHealth(customUrl) {
  const base = (customUrl || API_BASE_URL || '').replace(/\/$/, '');
  if (!base) {
    return { ok: false, status: null, message: 'No API base URL is configured. Set VITE_API_BASE_URL in .env.' };
  }
  try {
    const res = await axios.get(`${base}${ENDPOINTS.health}`, { timeout: 5000 });
    return {
      ok: res.status >= 200 && res.status < 300,
      status: res.status,
      message: res.data?.message || 'Backend responded successfully.',
      data: res.data?.data || null,
    };
  } catch (err) {
    return { ok: false, status: err.response?.status ?? null, message: getApiErrorMessage(err, 'Unable to reach backend endpoint.') };
  }
}

export default api;
