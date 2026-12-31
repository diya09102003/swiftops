import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useStore, isLate, ZONES } from '../context/DataContext';
import { exportOrders } from '../utils/csvExport';

export default function AnalyticsPage() {
  const { orders } = useStore();
  const byZone = Object.keys(ZONES).map((zone) => ({ zone, orders: orders.filter((o) => o.zone === zone).length }));
  const state = [{ name: 'Delivered', value: orders.filter((o) => o.delivered).length, color: '#10b981' }, { name: 'On time', value: orders.filter((o) => !o.delivered && !isLate(o)).length, color: '#f59e0b' }, { name: 'Late', value: orders.filter(isLate).length, color: '#ef4444' }];
  return (
    <>
      <button className="btn !w-auto" onClick={() => exportOrders(orders)}>Export CSV</button>
      <div className="card"><h2>Orders by zone</h2><ResponsiveContainer height={260}><BarChart data={byZone}><XAxis dataKey="zone" interval={0} tick={{ fontSize: 11 }} /><YAxis /><Tooltip /><Bar dataKey="orders" fill="#FC8019" /></BarChart></ResponsiveContainer></div>
      <div className="card"><h2>Order status</h2><ResponsiveContainer height={260}><PieChart><Pie data={state} dataKey="value" innerRadius={60} label={({ name }) => name}>{state.map((s) => <Cell key={s.name} fill={s.color} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
    </>
  );
}
