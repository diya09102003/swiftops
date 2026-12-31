import AddForm from '../dashboard/AddForm';
import { LogOut } from 'lucide-react';
import { logout } from '../../lib/api';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import CoPilot from '../dashboard/CoPilot';
import { useStore, isLate, ZONES } from '../../context/DataContext';

export default function Navbar() {
  const s = useStore();
  const late = s.orders.filter(isLate).length;
  return (
        <header className="space-y-2">
          <div className="flex items-center gap-2">
            <select className="field !w-auto min-w-0 flex-1 md:flex-none" aria-label="Zone" value={s.zone} disabled={!s.manager} onChange={(e) => s.setZone(e.target.value)}>
              {['All Jaipur', ...Object.keys(ZONES)].map((z) => <option key={z} value={z}>{z === 'All Jaipur' ? 'All zones' : z}</option>)}
            </select>
            <AddForm kind="order" />
            {s.manager && <AddForm kind="zone" />}
            <Link to="/orders" className="relative ml-auto shrink-0 rounded-lg border border-slate-600 p-2" aria-label={`${late} late orders`}>
              <Bell size={22} />
              {late > 0 && <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-red-500 px-1 text-center text-xs font-bold leading-5 text-white">{late}</span>}
            </Link>
            <button className="shrink-0 rounded-lg border border-slate-600 p-2 md:hidden" aria-label="Log out" onClick={logout}><LogOut size={22} /></button>
          </div>
          <p className="text-xs text-slate-400">Signed in as {s.manager ? 'City Manager · all zones' : `Hub Supervisor · ${s.zone} only`}</p>
          <input className="field md:!w-80" placeholder="Search order ID or restaurant" value={s.search} onChange={(e) => s.setSearch(e.target.value)} />
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-400">Demo:</span>
            <button className="ghost !w-auto !py-1" onClick={() => s.setSim(!s.sim)}>Rider movement {s.sim ? 'ON' : 'OFF'}</button>
            <button className="ghost !w-auto !py-1" onClick={() => s.setSpeed(s.speed === 1 ? 2 : 1)}>Speed {s.speed}x</button>
          </div>
          <CoPilot />
        </header>
  );
}
