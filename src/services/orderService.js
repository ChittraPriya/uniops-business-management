import api, { ENDPOINTS } from './api.js';

export async function listOrders(params = {}) {
  const res = await api.get(ENDPOINTS.orders, { params });
  return res.data;
}
export async function getOrder(id) {
  const res = await api.get(`${ENDPOINTS.orders}/${id}`);
  return res.data.data;
}
export async function createOrder(payload) {
  const res = await api.post(ENDPOINTS.orders, payload);
  return res.data.data;
}
export async function confirmOrder(id) {
  const res = await api.post(`${ENDPOINTS.orders}/${id}/confirm`);
  return res.data.data;
}
export async function updateOrderStatus(id, payload) {
  const res = await api.patch(`${ENDPOINTS.orders}/${id}/status`, payload);
  return res.data.data;
}
