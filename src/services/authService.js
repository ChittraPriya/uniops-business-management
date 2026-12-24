import api, { ENDPOINTS, tokenStorage } from './api.js';

function normalizeSession(payload) {
  const token = payload?.token || null;
  const user = payload?.user || null;
  const organization = payload?.organization ?? (user?.organizationId && typeof user.organizationId === 'object' ? user.organizationId : null);
  return { token, user, organization };
}

export async function login(credentials, { remember = true } = {}) {
  const res = await api.post(ENDPOINTS.auth.login, credentials);
  const session = normalizeSession(res.data?.data);
  if (!session.token || !session.user) {
    throw new Error('Login response was missing authentication data.');
  }
  tokenStorage.set(session.token, remember);
  tokenStorage.setCachedUser(session.user);
  return session;
}

export async function fetchCurrentUser() {
  const res = await api.get(ENDPOINTS.auth.me);
  const user = res.data?.data || null;
  if (!user) throw new Error('Unable to load current user profile.');
  tokenStorage.setCachedUser(user);
  const organization = user.organizationId && typeof user.organizationId === 'object' ? user.organizationId : null;
  return { user, organization };
}

export async function logout() {
  try {
    await api.post(ENDPOINTS.auth.logout);
  } catch {
    // stateless JWT: client discard is authoritative
  } finally {
    tokenStorage.clear();
  }
}

export function getCachedSession() {
  const token = tokenStorage.get();
  const user = tokenStorage.getCachedUser();
  return { token, user };
}
