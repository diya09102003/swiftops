import { api } from '../lib/api';

export const getDashboard = () => api('/dashboard');
export const postOrderAction = (path: string, body: object) => api(path, body);
