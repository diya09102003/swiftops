import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { io } from 'socket.io-client';
import { API_URL } from '../lib/api';
import { getDashboard, postOrderAction } from '../services/orderService';
import { moveRiders } from '../utils/simulationEngine';
import { useAuth } from './AuthContext';

export const ZONES: Record<string, [number, number]> = { 'Malviya Nagar': [26.853, 75.815], 'Vaishali Nagar': [26.9115, 75.743], 'C-Scheme': [26.9124, 75.8], 'Tonk Road': [26.87, 75.795] };
export type Rider = { id: number; name: string; zone: string; pos: [number, number]; live?: boolean; online?: boolean };
export type Order = { id: number; zone: string; restaurant: string; amount: number; age: number; riderId?: number; delivered: boolean; accepted?: boolean; picked?: boolean };

export const isLate = (o: Order) => !o.delivered && o.age > 35;

function useData() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [riders, setRiders] = useState<Rider[]>([]);
  const [error, setError] = useState('');
  const [hubs, setHubs] = useState<{ name: string; surge: number }[]>([]);
  const [zoneChoice, setZone] = useState('All Jaipur');
  const [search, setSearch] = useState('');
  const [sim, setSim] = useState(true);
  const [speed, setSpeed] = useState(1);
  const manager = profile?.role === 'CITY_MANAGER';
  const zone = manager ? zoneChoice : profile?.assignedHub ?? 'Malviya Nagar';

  async function load() {
    try {
      const data = await getDashboard();
      setOrders(data.orders);
      Object.keys(ZONES).forEach((z) => delete ZONES[z]);
      for (const h of data.hubs) ZONES[h.name] = [h.lat, h.lng];
      setHubs(data.hubs);
      setRiders((old) => data.riders.map((r: Rider & { lat: number; lng: number }) => ({ ...r,
        pos: r.live ? [(r as any).gpsLat, (r as any).gpsLng] : old.find((x) => x.id === r.id)?.pos ?? [r.lat + ((r.id * 37) % 25 - 12) / 1000, r.lng + ((r.id * 53) % 25 - 12) / 1000] })));
    } catch (err) { setError((err as Error).message); }
  }

  useEffect(() => {
    load();
    const socket = io(API_URL || location.origin, { auth: { token: localStorage.getItem('token') } });
    socket.on('changed', load);
    const timer = setInterval(load, 30000);
    return () => { socket.close(); clearInterval(timer); };
  }, []);

  // Rider movement is simulated in the browser and is not saved
  useEffect(() => {
    // Made-up movement is only for the demo; real accounts show where riders actually are
    if (!sim || (profile as { own?: boolean } | null)?.own) return;
    const timer = setInterval(() => setRiders(moveRiders), 2000 / speed);
    return () => clearInterval(timer);
  }, [sim, speed, profile]);

  async function send(path: string, body: object) {
    setError('');
    try { await postOrderAction(path, body); await load(); }
    catch (err) { setError((err as Error).message); await load(); }
  }

  const saveSurge = (zone: string, surge: number) => send('/hubs/surge', { zone, surge });
  const busy = new Set(orders.filter((o) => !o.delivered).map((o) => o.riderId));
  const inZone = (x: { zone: string }) => zone === 'All Jaipur' || x.zone === zone;
  const assign = (orderId: number, riderId: number) => send(`/orders/${orderId}/assign`, { riderId, expectedRiderId: orders.find((o) => o.id === orderId)?.riderId ?? null });
  const deliver = (orderId: number) => send(`/orders/${orderId}/deliver`, {});
  const addOrder = () => send('/orders', { zone: zone === 'All Jaipur' ? 'Malviya Nagar' : zone });
  const own = Boolean((profile as { own?: boolean } | null)?.own);
  return { own, reload: load, manager, zone, setZone, search, setSearch, sim, setSim, speed, setSpeed, busy, assign, deliver, addOrder, error, hubs, saveSurge,
    orders: orders.filter(inZone), riders: riders.filter(inZone), allRiders: riders };
}

const Context = createContext({} as ReturnType<typeof useData>);
export const useStore = () => useContext(Context);
export const DataProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useData()}>{children}</Context.Provider>;
