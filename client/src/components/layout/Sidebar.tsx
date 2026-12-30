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
      <nav className="space-y-1 bg-slate-950 p-3">
        <h1 className="p-2 text-2xl font-bold text-[#FC8019]">SwiftOps</h1>
        {links.filter(([to]) => s.manager || to !== '/surge-control').map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end className={({ isActive }) => `flex gap-3 rounded-lg px-3 py-2 ${isActive ? 'bg-[#FC8019] text-slate-900' : ''}`}><Icon size={20} />{label}</NavLink>
        ))}
        <p className="px-3 pt-6 text-sm">{profile?.name}<br />{s.manager ? 'City Manager' : 'Hub Supervisor'}</p>
        <button className="flex gap-3 px-3 py-2" onClick={logout}><LogOut size={20} />Log out</button>
      </nav>
  );
}
