import AddForm from '../components/dashboard/AddForm';
import { useState } from 'react';
import { api } from '../lib/api';
import { useStore, isLate } from '../context/DataContext';
import KpiCard from '../components/dashboard/KpiCard';
import LiveMap from '../components/dashboard/LiveMap';
import OrderQueue from '../components/dashboard/OrderQueue';

export default function ControlTower() {
  const { orders, riders, busy, own, hubs, reload } = useStore();
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState('');
  async function run(path: string) {
    setNote('Please wait…');
    try { await api(path, {}); await reload(); setNote(''); }
    catch (err) { setNote((err as Error).message); }
    setConfirming(false);
  }
  const active = orders.filter((o) => !o.delivered);
  const cards = [['Active orders', active.length], ['Riders busy', `${riders.filter((r) => busy.has(r.id)).length} / ${riders.length}`], ['Delivered', orders.length - active.length], ['Late orders', orders.filter(isLate).length]];
  return (
    <>
      {own && !hubs.length && (
        <div className="card space-y-2 text-center">
          <h2 className="text-lg font-bold">Your workspace is empty</h2>
          <p className="text-slate-400">Load sample data to explore, or start fresh: add a zone, then riders and orders.</p>
          <button className="btn !w-auto" onClick={() => run('/workspace/demo')}>Load demo data</button>{' '}
          <AddForm kind="zone" />
        </div>
      )}
      {own && hubs.length > 0 && <button className="ghost !w-auto" onClick={() => (confirming ? run('/workspace/clear') : setConfirming(true))}>{confirming ? 'Tap again to delete all your data' : 'Clear my data'}</button>}
      {note && <p role="status" className="text-amber-300">{note}</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{cards.map(([label, value]) => <KpiCard key={label} label={String(label)} value={value} />)}</div>
      <div className="grid gap-3 xl:grid-cols-[7fr_3fr]">
        <LiveMap />
        <div className="max-h-[500px] overflow-y-auto"><OrderQueue onlyActive /></div>
      </div>
    </>
  );
}
