import AddForm from '../components/dashboard/AddForm';
import { useState } from 'react';
import { api } from '../lib/api';
import { useStore } from '../context/DataContext';

export default function FleetPage() {
  const { riders, busy, orders, reload } = useStore();
  const [link, setLink] = useState('');

  async function createLink(id: number) {
    try {
      const { token } = await api(`/rider/${id}/link`, {});
      setLink(`${location.origin}/rider#${token}`);
    } catch (err) { setLink((err as Error).message); }
  }

  return (
    <>
      <AddForm kind="rider" />
      {link && <div className="card break-all">Private rider link, valid for 30 days. A new link cancels the old one:<br /><a className="underline" href={link} target="_blank" rel="noreferrer">{link}</a><br />Send this to the rider. Their own phone shares the location.
        {link.startsWith('http') && <button className="ghost mt-2 !w-auto" onClick={() => navigator.clipboard.writeText(link)}>Copy link</button>}</div>}
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {riders.map((r) => (
          <div key={r.id} className="card">
            <b>{r.name}</b><br />{r.zone}<br />{r.online === false ? '⚫ Offline' : busy.has(r.id) ? '🟠 Busy' : '🟢 Available'} · {orders.filter((o) => o.delivered && o.riderId === r.id).length} delivered
            {r.live && <p>📡 Live GPS</p>}
            {orders.filter((o) => !o.delivered && o.riderId === r.id).map((o) => <p key={o.id} className="text-sm">Now on #ORD-{o.id} · {o.picked ? 'Picked up' : o.accepted ? 'Accepted' : 'Not accepted yet'}</p>)}
            <button className="ghost mt-2" onClick={() => createLink(r.id)}>Rider link</button>{' '}
            <button className="ghost mt-2" onClick={() => api(`/riders/${r.id}/online`, { online: r.online === false }).then(reload).catch((err) => setLink(err.message))}>{r.online === false ? 'Set online' : 'Set offline'}</button>
          </div>
        ))}
      </div>
    </>
  );
}
