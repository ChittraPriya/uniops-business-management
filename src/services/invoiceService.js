import api, { ENDPOINTS } from './api.js';

export async function listInvoices(params = {}) {
  const res = await api.get(ENDPOINTS.invoices, { params });
  return res.data;
}
export async function getInvoice(id) {
  const res = await api.get(`${ENDPOINTS.invoices}/${id}`);
  return res.data.data;
}
export async function getPrintableInvoice(id) {
  const res = await api.get(`${ENDPOINTS.invoices}/${id}/print`);
  return res.data.data;
}
export async function recordPayment(id, payload) {
  const res = await api.patch(`${ENDPOINTS.invoices}/${id}/payment`, payload);
  return res.data.data;
}
