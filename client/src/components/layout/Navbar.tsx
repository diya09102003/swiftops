import { Bell } from 'lucide-react';
import CoPilot from '../dashboard/CoPilot';
import { useStore, isLate, ZONES } from '../../context/DataContext';

export default function Navbar() {
  const s = useStore();
  return (
        <header className="flex flex-wrap items-center gap-2">
          <select className="field !w-auto" aria-label="Zone" value={s.zone} disabled={!s.manager} onChange={(e) => s.setZone(e.target.value)}>
            {['All Jaipur', ...Object.keys(ZONES)].map((z) => <option key={z}>{z}</option>)}
          </select>
          <input className="field order-last !w-full sm:order-none sm:!w-64" placeholder="Search order ID or restaurant" value={s.search} onChange={(e) => s.setSearch(e.target.value)} />
          <button className="ghost !w-auto" onClick={() => s.setSim(!s.sim)}>Simulation {s.sim ? 'ON' : 'OFF'}</button>
          <button className="ghost !w-auto" onClick={() => s.setSpeed(s.speed === 1 ? 2 : 1)}>{s.speed}x</button>
          <span className="flex gap-1 text-red-400"><Bell size={20} />{s.orders.filter(isLate).length} late</span>
          <button className="btn !w-auto" onClick={s.addOrder}>New order</button>
          <CoPilot />
        </header>
  );
}
