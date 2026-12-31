import ZonePicker from './ZonePicker';
import { useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { useStore, ZONES } from '../../context/DataContext';

export default function AddForm({ kind }: { kind: 'order' | 'rider' | 'zone' }) {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const own = s.zone === 'All Jaipur' ? Object.keys(ZONES)[0] : s.zone;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      const data = Object.fromEntries(new FormData(form));
      const res = await api({ order: '/orders', rider: '/riders', zone: '/hubs' }[kind], data);
      setMessage(kind === 'zone' ? 'Zone added. Now add riders to it.' : kind === 'rider' ? 'Rider added.' : res.rider ? `#ORD-${res.id} created and given to ${res.rider}.` : `#ORD-${res.id} created. Waiting for a free rider.`);
      form.reset();
      if (kind === 'zone') { await s.reload(); setOpen(false); }
    } catch (err) { setMessage((err as Error).message); }
    setBusy(false);
  }

  return (
    <>
      <button type="button" className="btn !w-auto shrink-0" onClick={() => { setOpen(true); setMessage(''); }}>+ {{ order: 'Order', rider: 'Add rider', zone: 'Zone' }[kind]}</button>
      {open && (
        <div className="fixed inset-0 z-[1200] grid place-items-center bg-black/70 p-4">
          <form className="max-h-full w-full max-w-sm space-y-3 overflow-y-auto rounded-xl bg-slate-950 p-5" onSubmit={submit}>
            <h2 className="text-lg font-bold">{{ order: 'New order', rider: 'New rider', zone: 'New zone' }[kind]}</h2>
            {kind === 'zone' ? <ZonePicker /> : <>
            {kind === 'order' ? <>
              <input className="field" name="restaurant" placeholder="Restaurant name" maxLength={60} required />
              <input className="field" name="amount" type="number" min={1} max={100000} defaultValue={250} aria-label="Amount in rupees" required />
            </> : <input className="field" name="name" placeholder="Rider name" maxLength={40} required />}
            <select className="field" name="zone" aria-label="Zone" defaultValue={own}>
              {(s.manager ? Object.keys(ZONES) : [own]).map((z) => <option key={z}>{z}</option>)}
            </select>
            </>}
            {kind === 'order' && <p className="text-xs text-slate-400">Surge of the zone is added to the amount.</p>}
            {message && <p role="status" className="text-amber-300">{message}</p>}
            <button className="btn" disabled={busy}>Save</button>
            <button type="button" className="ghost" onClick={() => setOpen(false)}>Close</button>
          </form>
        </div>
      )}
    </>
  );
}
