import api, { ENDPOINTS } from './api.js';

export async function listCustomers(params = {}) {
  const res = await api.get(ENDPOINTS.customers, { params });
  return res.data;
}

export async function getCustomer(id) {
  const res = await api.get(`${ENDPOINTS.customers}/${id}`);
  return res.data.data; // { customer, orderHistory }
}

export async function createCustomer(payload) {
  const res = await api.post(ENDPOINTS.customers, payload);
  return res.data.data;
}

export async function updateCustomer(id, payload) {
  const res = await api.patch(`${ENDPOINTS.customers}/${id}`, payload);
  return res.data.data;
}

export async function archiveCustomer(id) {
  const res = await api.delete(`${ENDPOINTS.customers}/${id}`);
  return res.data.data;
}
