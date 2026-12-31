import { useState } from 'react';
import OrderDrawer from './OrderDrawer';
import { useStore, isLate, type Order } from '../../context/DataContext';

export default function OrderQueue({ onlyActive = false }) {
  const { orders, search, allRiders } = useStore();
  const [openId, setOpenId] = useState<number>();
  const open = orders.find((o) => o.id === openId);
  const status = (o: Order) => o.delivered ? 'Delivered' : !o.riderId ? 'Waiting for rider' : isLate(o) ? 'Delayed' : 'In progress';
  // Who has the order, and how far along it is
  const rider = (o: Order) => {
    const name = allRiders.find((r) => r.id === o.riderId)?.name;
    return name ? `🛵 ${name} · ${o.picked ? 'Picked up' : o.accepted ? 'Accepted' : 'Not accepted yet'}` : '';
  };
  const shown = orders.filter((o) => !(onlyActive && o.delivered) && `${o.id} ${o.restaurant}`.toLowerCase().includes(search.toLowerCase().replace('#', ''))).sort((a, b) => b.age - a.age);
  return (
    <>
      {shown.map((o) => (
        <button key={o.id} onClick={() => setOpenId(o.id)} className={`card mb-2 flex w-full flex-wrap justify-between gap-2 border text-left ${isLate(o) ? 'border-red-500' : 'border-transparent'}`}>
          <b>#ORD-{o.id}</b><span>{o.restaurant} → {o.zone}</span><span>{o.age} min · {status(o)}</span>
          {o.riderId && !o.delivered && <span className="w-full text-sm text-slate-400">{rider(o)}</span>}
        </button>
      ))}
      {open && (
        <OrderDrawer order={open} status={status(open)} onClose={() => setOpenId(undefined)} />
      )}
    </>
  );
}
