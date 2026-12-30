import { useState } from 'react';
import OrderDrawer from './OrderDrawer';
import { useStore, isLate, type Order } from '../../context/DataContext';

export default function OrderQueue({ onlyActive = false }) {
  const { orders, search } = useStore();
  const [openId, setOpenId] = useState<number>();
  const open = orders.find((o) => o.id === openId);
  const status = (o: Order) => o.delivered ? 'Delivered' : !o.riderId ? 'Waiting for rider' : isLate(o) ? 'Delayed' : 'In progress';
  const shown = orders.filter((o) => !(onlyActive && o.delivered) && `${o.id} ${o.restaurant}`.toLowerCase().includes(search.toLowerCase().replace('#', ''))).sort((a, b) => b.age - a.age);
  return (
    <>
      {shown.map((o) => (
        <button key={o.id} onClick={() => setOpenId(o.id)} className={`card mb-2 flex w-full flex-wrap justify-between gap-2 border text-left ${isLate(o) ? 'border-red-500' : 'border-transparent'}`}>
          <b>#ORD-{o.id}</b><span>{o.restaurant} → {o.zone}</span><span>{o.age} min · {status(o)}</span>
        </button>
      ))}
      {open && (
        <OrderDrawer order={open} status={status(open)} onClose={() => setOpenId(undefined)} />
      )}
    </>
  );
}
