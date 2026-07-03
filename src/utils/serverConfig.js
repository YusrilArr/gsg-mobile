import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_IP = '10.132.96.249';
const PORT = '5000';

let _baseUrl = `http://${DEFAULT_IP}:${PORT}/api`;

export async function initServerConfig() {
  try {
    const ip = await AsyncStorage.getItem('server_ip');
    if (ip) _baseUrl = `http://${ip}:${PORT}/api`;
  } catch {}
}

export function getBaseUrl() {
  return _baseUrl;
}

export async function setServerIp(ip) {
  const clean = ip.trim();
  _baseUrl = `http://${clean}:${PORT}/api`;
  await AsyncStorage.setItem('server_ip', clean);
}

export async function getStoredIp() {
  try {
    return (await AsyncStorage.getItem('server_ip')) || DEFAULT_IP;
  } catch {
    return DEFAULT_IP;
  }
}
