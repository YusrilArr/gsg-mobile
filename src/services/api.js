import AsyncStorage from '@react-native-async-storage/async-storage';
import { getBaseUrl } from '../constants/api';

async function getToken() {
  return await AsyncStorage.getItem('token');
}

async function request(method, path, body = null, requireAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (requireAuth) {
    const token = await getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(`${getBaseUrl()}${path}`, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Terjadi kesalahan');
  return data;
}

export const api = {
  post: (path, body, requireAuth = true) => request('POST', path, body, requireAuth),
  get: (path, requireAuth = true) => request('GET', path, null, requireAuth),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};
