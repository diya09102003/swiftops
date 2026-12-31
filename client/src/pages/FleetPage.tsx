import AddForm from '../components/dashboard/AddForm';
import { useState } from 'react';
import { api } from '../lib/api';
import { useStore } from '../context/DataContext';

export default function FleetPage() {
  const { riders, busy, orders, reload } = useStore();
  // The link panel opens inside the card of the rider it belongs to
  const [panel, setPanel] = useState<{ id: number; url?: string; note: string }>();

  // Remembered on this device: which riders were sent their link from here
  const [shared, setShared] = useState<Record<number, string>>(() => {
    try { return JSON.parse(localStorage.getItem('sharedLinks') || '{}'); } catch { return {}; }
  });
  function markShared(id: number) {
    const next = { ...shared, [id]: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) };
    setShared(next);
    localStorage.setItem('sharedLinks', JSON.stringify(next));
  }

  async function createLink(id: number) {
    try {
      const { token } = await api(`/rider/${id}/link`, {});
      setPanel({ id, url: `${location.origin}/rider#${token}`, note: '' });
    } catch (err) { setPanel({ id, note: (err as Error).message }); }
  }

  async function copy(id: number, url: string) {
    try { await navigator.clipboard.writeText(url); setPanel({ id, url, note: 'Link copied' }); }
    catch { setPanel({ id, url, note: 'Could not copy. Use WhatsApp instead.' }); }
  }

  return (
    <>
      <AddForm kind="rider" />
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4 items-start">
        {riders.map((r) => (
          <div key={r.id} className="card">
            <b>{r.name}</b><br />{r.zone}<br />{r.online === false ? '⚫ Offline' : busy.has(r.id) ? '🟠 Busy' : '🟢 Available'} · {orders.filter((o) => o.delivered && o.riderId === r.id).length} delivered
            {r.live && <p>📡 Live GPS</p>}
            {orders.filter((o) => !o.delivered && o.riderId === r.id).map((o) => <p key={o.id} className="text-sm">Now on #ORD-{o.id} · {o.picked ? 'Picked up' : o.accepted ? 'Accepted' : 'Not accepted yet'}</p>)}
            {shared[r.id] && <p className="text-sm text-green-400">✓ Link shared on WhatsApp · {shared[r.id]}</p>}
            <button className="ghost mt-2" onClick={() => createLink(r.id)}>Rider link</button>{' '}
            <button className="ghost mt-2" onClick={() => api(`/riders/${r.id}/online`, { online: r.online === false }).then(reload).catch((err) => setPanel({ id: r.id, note: err.message }))}>{r.online === false ? 'Set online' : 'Set offline'}</button>
            {panel?.id === r.id && (
              <div className="mt-3 space-y-2 border-t border-slate-700 pt-3 text-sm">
                {panel.url && <>
                  <p className="text-slate-400">Link for {r.name}. Valid 30 days; a new link cancels the old one.</p>
                  <a className="btn block !py-2 text-center" target="_blank" rel="noreferrer" onClick={() => markShared(r.id)} href={`https://wa.me/?text=${encodeURIComponent(`Hi ${r.name}, open your SwiftOps rider screen: ${panel.url}`)}`}>Send on WhatsApp</a>
                  <div className="flex gap-2">
                    <button className="ghost !py-2" onClick={() => copy(r.id, panel.url!)}>Copy link</button>
                    <a className="ghost block !py-2 text-center" target="_blank" rel="noreferrer" href={panel.url}>Open</a>
                  </div>
                </>}
                {panel.note && <p role="status" className="text-amber-300">{panel.note}</p>}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
