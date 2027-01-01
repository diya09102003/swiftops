import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';
import { useStore, isLate, ZONES } from '../context/DataContext';
import { exportOrders } from '../utils/csvExport';

export default function AnalyticsPage() {
  const { orders } = useStore();
  const byZone = Object.keys(ZONES).map((zone) => ({ zone, orders: orders.filter((o) => o.zone === zone).length }));
  const state = [{ name: 'Delivered', value: orders.filter((o) => o.delivered).length, color: '#10b981' }, { name: 'On time', value: orders.filter((o) => !o.delivered && !isLate(o)).length, color: '#f59e0b' }, { name: 'Late', value: orders.filter(isLate).length, color: '#ef4444' }];
  return (
    <>
      <button className="btn !w-auto" onClick={() => exportOrders(orders)}>Export CSV</button>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card min-w-0"><h2 className="font-bold">Orders by zone</h2><ResponsiveContainer height={280}><BarChart data={byZone}><XAxis dataKey="zone" interval={0} tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} /><YAxis allowDecimals={false} width={35} /><Tooltip /><Bar dataKey="orders" fill="#FC8019" /></BarChart></ResponsiveContainer></div>
        {/* Counts sit in a legend, so labels cannot overlap when a slice is zero */}
        <div className="card min-w-0"><h2 className="font-bold">Order status</h2><ResponsiveContainer height={280}><PieChart><Pie data={state} dataKey="value" innerRadius={55} outerRadius={90}>{state.map((s) => <Cell key={s.name} fill={s.color} />)}</Pie><Tooltip /><Legend formatter={(name: string) => `${name}: ${state.find((s) => s.name === name)?.value}`} /></PieChart></ResponsiveContainer></div>
      </div>
    </>
  );
}
