import { NavLink } from 'react-router-dom';
import { Map, ClipboardList, Bike, Zap, BarChart3, LogOut } from 'lucide-react';
import { logout } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/DataContext';

export default function Sidebar() {
  const { profile } = useAuth();
  const s = useStore();
  const links = [['/', 'Control tower', Map], ['/orders', 'Orders', ClipboardList], ['/riders', 'Riders', Bike], ['/surge-control', 'Surge control', Zap], ['/analytics', 'Analytics', BarChart3]] as const;
  return (
      <nav className="fixed inset-x-0 bottom-0 z-[1100] flex justify-around bg-slate-950 px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] md:static md:block md:space-y-1 md:p-3">
        <h1 className="hidden md:block p-2 text-2xl font-bold text-[#FC8019]">SwiftOps</h1>
        {links.filter(([to]) => s.manager || to !== '/surge-control').map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end className={({ isActive }) => `flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-2 text-center text-[11px] leading-tight md:flex-row md:gap-3 md:px-3 md:text-left md:text-base ${isActive ? 'bg-[#FC8019] text-slate-900' : ''}`}><Icon size={20} />{label}</NavLink>
        ))}
        <p className="hidden md:block px-3 pt-6 text-sm">{profile?.name}<br />{s.manager ? 'City Manager' : 'Hub Supervisor'}</p>
        <button className="hidden flex-col items-center gap-1 px-1 py-2 text-[11px] md:flex md:flex-row md:gap-3 md:px-3 md:text-base" onClick={logout}><LogOut size={20} />Log out</button>
      </nav>
  );
}
