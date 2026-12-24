import api, { ENDPOINTS } from './api.js';

function unwrap(res) {
  return res.data;
}

export async function getDashboardMetrics() {
  const res = await api.get(ENDPOINTS.dashboard);
  return unwrap(res).data;
}
