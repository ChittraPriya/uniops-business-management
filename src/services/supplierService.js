import api, { ENDPOINTS } from './api.js';

export async function listSuppliers(params = {}) {
  const res = await api.get(ENDPOINTS.suppliers, { params });
  return res.data;
}
export async function getSupplier(id) {
  const res = await api.get(`${ENDPOINTS.suppliers}/${id}`);
  return res.data.data;
}
export async function createSupplier(payload) {
  const res = await api.post(ENDPOINTS.suppliers, payload);
  return res.data.data;
}
export async function updateSupplier(id, payload) {
  const res = await api.patch(`${ENDPOINTS.suppliers}/${id}`, payload);
  return res.data.data;
}
