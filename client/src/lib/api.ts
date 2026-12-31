export const API_URL = import.meta.env.VITE_API_URL ?? '';

export async function api(path: string, body?: object, token = localStorage.getItem('token')) {
  const res = await fetch(`${API_URL}/api${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token && token === localStorage.getItem('token')) logout();
  if (!res.ok) throw new Error(data.error || 'Server is not responding. Is it running?');
  return data;
}

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('profile');
  location.assign('/login');
}
