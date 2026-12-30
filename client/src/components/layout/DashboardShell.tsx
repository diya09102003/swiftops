import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useStore } from '../../context/DataContext';

export default function DashboardShell() {
  const { error } = useStore();
  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <Sidebar />
      <main className="min-w-0 space-y-4 p-3 pb-40 md:p-4 md:pb-24">
        <Navbar />
        {error && <p role="alert" className="text-red-400">{error}</p>}
        <Outlet />
      </main>
    </div>
  );
}
