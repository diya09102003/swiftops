import { useStore, isLate } from '../context/DataContext';
import KpiCard from '../components/dashboard/KpiCard';
import LiveMap from '../components/dashboard/LiveMap';
import OrderQueue from '../components/dashboard/OrderQueue';

export default function ControlTower() {
  const { orders, riders, busy } = useStore();
  const active = orders.filter((o) => !o.delivered);
  const cards = [['Active orders', active.length], ['Riders busy', `${riders.filter((r) => busy.has(r.id)).length} / ${riders.length}`], ['Delivered', orders.length - active.length], ['Late orders', orders.filter(isLate).length]];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{cards.map(([label, value]) => <KpiCard key={label} label={String(label)} value={value} />)}</div>
      <div className="grid gap-3 xl:grid-cols-[7fr_3fr]">
        <LiveMap />
        <div className="max-h-[500px] overflow-y-auto"><OrderQueue onlyActive /></div>
      </div>
    </>
  );
}
