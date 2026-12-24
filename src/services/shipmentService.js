import api, { ENDPOINTS } from './api.js';

export async function listShipments(params = {}) {
  const res = await api.get(ENDPOINTS.shipments, { params });
  return res.data;
}
export async function getShipment(id) {
  const res = await api.get(`${ENDPOINTS.shipments}/${id}`);
  return res.data.data;
}
export async function createShipment(payload) {
  const res = await api.post(ENDPOINTS.shipments, payload);
  return res.data.data;
}
export async function updateShipmentStatus(id, payload) {
  const res = await api.patch(`${ENDPOINTS.shipments}/${id}/status`, payload);
  return res.data.data;
}
export async function updateDeliveryPartner(id, deliveryPartner) {
  const res = await api.patch(`${ENDPOINTS.shipments}/${id}/partner`, { deliveryPartner });
  return res.data.data;
}
