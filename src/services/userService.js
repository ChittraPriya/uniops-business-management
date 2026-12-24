import api, { ENDPOINTS } from './api.js';

export async function listUsers(params = {}) {
  const res = await api.get(ENDPOINTS.users, { params });
  return res.data;
}
export async function createUser(payload) {
  const res = await api.post(ENDPOINTS.users, payload);
  return res.data.data;
}
export async function updateUser(id, payload) {
  const res = await api.patch(`${ENDPOINTS.users}/${id}`, payload);
  return res.data.data;
}
export async function assignUserRole(id, role) {
  const res = await api.patch(`${ENDPOINTS.users}/${id}/role`, { role });
  return res.data.data;
}
export async function setUserStatus(id, isActive) {
  const res = await api.patch(`${ENDPOINTS.users}/${id}/status`, { isActive });
  return res.data.data;
}
