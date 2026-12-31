import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Me = { name: string; online: boolean; order: { id: number; restaurant: string; zone: string; amount: number; picked: boolean; accepted: boolean } | null };

export default function RiderPage() {
  const token = location.hash.slice(1) || localStorage.getItem('riderToken') || '';
  if (location.hash && !localStorage.getItem('token')) localStorage.setItem('riderToken', token);
  const [install, setInstall] = useState<any>(null);
  useEffect(() => {
    const save = (e: Event) => { e.preventDefault(); setInstall(e); };
    addEventListener('beforeinstallprompt', save);
    return () => removeEventListener('beforeinstallprompt', save);
  }, []);
  const [me, setMe] = useState<Me>();
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState('');
  const fail = (err: Error) => setMessage(err.message);
  const load = () => api('/rider/me', undefined, token).then(setMe).catch(fail);
  const send = (path: string, body: object = {}) => api(path, body, token).then(load).catch(fail);

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!sharing) return;
    if (!navigator.geolocation) return setMessage('This browser cannot share location.');
    let sent = 0;
    // Keeps the screen awake while sharing; the browser drops the lock when the page is hidden
    let lock: WakeLockSentinel | undefined;
    let stopped = false;
    const stayAwake = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (stopped) lock.release();
      } catch { setMessage('Keep your screen on while sharing.'); }
    };
    stayAwake();
    document.addEventListener('visibilitychange', stayAwake);
    const watch = navigator.geolocation.watchPosition(({ coords }) => {
      if (Date.now() - sent < 5000) return;
      sent = Date.now();
      api('/rider/location', { lat: coords.latitude, lng: coords.longitude }, token).then(() => setMessage(`Location sent at ${new Date().toLocaleTimeString()}`)).catch(fail);
    }, (err) => setMessage(err.message), { enableHighAccuracy: true });
    return () => {
      stopped = true;
      lock?.release();
      document.removeEventListener('visibilitychange', stayAwake);
      navigator.geolocation.clearWatch(watch);
    };
  }, [sharing]);

  return (
    <main className="mx-auto max-w-sm space-y-4 p-4 text-lg [&_button]:py-4">
      <h1 className="text-2xl font-bold text-[#FC8019]">{me?.name ?? 'Rider'}</h1>
      <div className="card">{me?.order ? `#ORD-${me.order.id}: ${me.order.restaurant} to ${me.order.zone}, ₹${me.order.amount}` : 'No active order'}</div>
      <button className="btn" onClick={() => setSharing(!sharing)}>{sharing ? 'Stop sharing location' : 'Share my location'}</button>
      {me?.order && !me.order.accepted && !me.order.picked ? (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn" onClick={() => send('/rider/accept')}>Accept</button>
          <button className="ghost" onClick={() => send('/rider/reject')}>Reject</button>
        </div>
      ) : me?.order && <button className="ghost" onClick={() => send(me.order?.picked ? '/rider/deliver' : '/rider/pickup')}>{me.order.picked ? 'Delivered' : 'Picked Up'}</button>}
      {me && <button className="ghost" onClick={() => send('/rider/online', { online: !me.online })}>{me.online ? '🟢 Online, tap to go offline' : '⚫ Offline, tap to go online'}</button>}
      {install && <button className="ghost" onClick={() => { install.prompt(); setInstall(null); }}>Install app</button>}
      {sharing && <p className="text-sm text-amber-300">Keep this app open. Location stops if you lock the phone or switch apps.</p>}
      <p role="status">{message}</p>
      <button className="text-sm text-slate-400 underline" onClick={() => { localStorage.removeItem('riderToken'); location.assign('/login'); }}>Not a rider? Go to staff login</button>
    </main>
  );
}
