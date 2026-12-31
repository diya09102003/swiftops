import { useStore, type Order } from '../../context/DataContext';

export default function OrderDrawer({ order: open, status, onClose }: { order: Order; status: string; onClose: () => void }) {
  const { allRiders, busy, assign, deliver } = useStore();
  return (
        <aside className="fixed inset-y-0 right-0 z-[1200] w-full max-w-sm space-y-3 overflow-y-auto bg-slate-950 p-6">
          <button className="ghost" onClick={onClose}>Close</button>
          <h2 className="text-xl font-bold">#ORD-{open.id}</h2>
          <p>{open.restaurant} → {open.zone}<br />₹{open.amount} · {open.age} min · {status}<br />Rider: {open.riderId ? `Rider ${open.riderId}` : 'None'}</p>
          {!open.delivered && (
            <select className="field" aria-label="Assign rider" value="" onChange={(e) => assign(open.id, Number(e.target.value))}>
              <option value="" disabled>{open.riderId ? 'Re-assign rider' : 'Assign rider'}</option>
              {allRiders.filter((r) => r.zone === open.zone && r.online && !busy.has(r.id)).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          )}
          {!open.delivered && !allRiders.some((r) => r.zone === open.zone && r.online && !busy.has(r.id)) && <p className="text-sm text-amber-400">All riders in {open.zone} are busy. A waiting order is assigned automatically when one becomes free.</p>}
          {open.riderId && !open.delivered && <button className="btn" onClick={() => deliver(open.id)}>Mark delivered</button>}
        </aside>
  );
}
