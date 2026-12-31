import AddForm from '../components/dashboard/AddForm';
import { useStore } from '../context/DataContext';

export default function SurgeControl() {
  const { orders, hubs, saveSurge } = useStore();
  return (
    <>
      <p className="text-sm text-slate-400">Zones are the areas you deliver in. Add each area once.</p>
      <AddForm kind="zone" />
      <p>Surge is saved on the server and applied to the price of new orders.</p>
      {hubs.map((h) => (
        <label key={h.name} className="card block">
          {h.name}: {orders.filter((o) => o.zone === h.name && !o.delivered).length} active orders, surge {h.surge.toFixed(1)}x
          <select className="field mt-2" value={h.surge.toFixed(1)} onChange={(e) => saveSurge(h.name, Number(e.target.value))}>
            {Array.from({ length: 11 }, (_, i) => (1 + i / 10).toFixed(1)).map((v) => <option key={v} value={v}>{v}x</option>)}
          </select>
        </label>
      ))}
    </>
  );
}
