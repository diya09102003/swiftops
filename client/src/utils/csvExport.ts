import type { Order } from '../context/DataContext';

export function exportOrders(orders: Order[]) {
    const rows = [['id', 'zone', 'restaurant', 'amount', 'minutes', 'rider', 'delivered'], ...orders.map((o) => [o.id, o.zone, o.restaurant, o.amount, o.age, o.riderId ?? '', o.delivered])];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' }));
    link.download = 'orders.csv';
    link.click();
    URL.revokeObjectURL(link.href);
}
