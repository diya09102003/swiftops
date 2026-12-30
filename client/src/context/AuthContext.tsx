export type Role = 'CITY_MANAGER' | 'POD_SUPERVISOR';
export type Profile = { name: string; role: Role; assignedHub: string };

// The server enforces permissions; this copy only decides what the UI shows
export function useAuth() {
  const saved = sessionStorage.getItem('profile');
  return { profile: saved ? (JSON.parse(saved) as Profile) : null };
}
