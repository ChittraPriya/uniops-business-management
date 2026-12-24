import api, { ENDPOINTS } from './api.js';

export async function getInventorySummary() {
  const res = await api.get(`${ENDPOINTS.inventory}/summary`);
  return res.data.data;
}
export async function listLowStock(params = {}) {
  const res = await api.get(`${ENDPOINTS.inventory}/low-stock`, { params });
  return res.data;
}
export async function listTransactions(params = {}) {
  const res = await api.get(`${ENDPOINTS.inventory}/transactions`, { params });
  return res.data;
}
export async function stockIn(payload) {
  const res = await api.post(`${ENDPOINTS.inventory}/stock-in`, payload);
  return res.data.data;
}
export async function stockOut(payload) {
  const res = await api.post(`${ENDPOINTS.inventory}/stock-out`, payload);
  return res.data.data;
}
export async function adjustStock(payload) {
  const res = await api.post(`${ENDPOINTS.inventory}/adjust`, payload);
  return res.data.data;
}
