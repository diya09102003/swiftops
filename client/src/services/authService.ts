import { api } from '../lib/api';

// Logs in, saves the session and opens the dashboard
export async function startSession(path: string, body: object) {
  const { token, profile } = await api(path, body);
  localStorage.removeItem('riderToken');
  localStorage.setItem('token', token);
  localStorage.setItem('profile', JSON.stringify(profile));
  location.assign('/');
}
