import api, { ENDPOINTS } from './api.js';

export async function listProducts(params = {}) {
  const res = await api.get(ENDPOINTS.products, { params });
  return res.data; // { data, meta }
}

export async function getProduct(id) {
  const res = await api.get(`${ENDPOINTS.products}/${id}`);
  return res.data.data;
}

export async function createProduct(payload) {
  const res = await api.post(ENDPOINTS.products, payload);
  return res.data.data;
}

export async function updateProduct(id, payload) {
  const res = await api.patch(`${ENDPOINTS.products}/${id}`, payload);
  return res.data.data;
}
