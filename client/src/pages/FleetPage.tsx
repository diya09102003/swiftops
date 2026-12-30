import { useState } from 'react';
import { api } from '../lib/api';
import { useStore } from '../context/DataContext';

export default function FleetPage() {
  const { riders, busy, orders } = useStore();
  const [link, setLink] = useState('');

  async function createLink(id: number) {
    try {
      const { token } = await api(`/rider/${id}/link`, {});
      setLink(`${location.origin}/rider#${token}`);
    } catch (err) { setLink((err as Error).message); }
  }

  return (
    <>
      {link && <div className="card break-all">Private rider link, valid for 30 days. A new link cancels the old one:<br /><a className="underline" href={link} target="_blank" rel="noreferrer">{link}</a></div>}
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {riders.map((r) => (
          <div key={r.id} className="card">
            <b>{r.name}</b><br />{r.zone}<br />{busy.has(r.id) ? '🟠 Busy' : '🟢 Available'} · {orders.filter((o) => o.delivered && o.riderId === r.id).length} delivered
            {r.live && <p>📡 Live GPS</p>}
            <button className="ghost mt-2" onClick={() => createLink(r.id)}>Rider link</button>
          </div>
        ))}
      </div>
    </>
  );
}
