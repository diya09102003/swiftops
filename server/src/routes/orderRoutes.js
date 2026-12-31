import { Router } from 'express';
import { fail } from '../utils/http.js';
import { dispatch } from '../utils/dispatch.js';

export function orderRoutes(query, notify) {
  const router = Router();
  const changed = (res, rows, error) => {
    if (!rows.length) return fail(res, 409, error);
    notify();
    res.json({ ok: true });
  };

  router.post('/', async (req, res) => {
    const restaurant = String(req.body?.restaurant ?? '').trim().slice(0, 60) || 'Spice Hub';
    const amount = Math.round(Number(req.body?.amount ?? 250));
    if (!(amount >= 1 && amount <= 100000)) return fail(res, 400, 'Enter an amount between 1 and 100000');
    const [order] = await query(`INSERT INTO orders (hub_id, restaurant, amount) SELECT id, $3, round($4::int * surge::numeric)::int FROM hubs
      WHERE name = $1 AND ($2::int IS NULL OR id = $2) AND org_id = $5 RETURNING id, hub_id`, [String(req.body?.zone), req.user.hub, restaurant, amount, req.user.org]);
    if (!order) return fail(res, 409, 'You cannot create orders in this zone');
    await dispatch(query, order.hub_id);
    const [given] = await query('SELECT r.name FROM orders o JOIN riders r ON r.id = o.rider_id WHERE o.id = $1', [order.id]);
    notify();
    res.json({ ok: true, id: order.id, rider: given?.name ?? null });
  });

  router.post('/:id/assign', async (req, res) => {
    try {
      changed(res, await query(`UPDATE orders o SET rider_id = r.id, accepted_at = NULL, picked_at = NULL FROM riders r WHERE r.online AND o.id = $1 AND r.id = $2 AND r.hub_id = o.hub_id
        AND o.delivered_at IS NULL AND ($3::int IS NULL OR o.hub_id = $3) AND o.rider_id IS NOT DISTINCT FROM $4::int AND o.hub_id IN (SELECT id FROM hubs WHERE org_id = $5) RETURNING o.id`, [Number(req.params.id) || 0, Number(req.body?.riderId) || 0, req.user.hub, req.body?.expectedRiderId ?? null, req.user.org]), 'Order was already changed or assignment is not allowed. Check the current rider.');
    } catch (err) {
      if (err.code !== '23505') throw err;
      fail(res, 409, 'Rider already has an active order');
    }
  });

  router.post('/:id/deliver', async (req, res) => {
    const rows = await query(`UPDATE orders SET delivered_at = now() WHERE id = $1 AND rider_id IS NOT NULL AND delivered_at IS NULL
      AND ($2::int IS NULL OR hub_id = $2) AND hub_id IN (SELECT id FROM hubs WHERE org_id = $3) RETURNING hub_id`, [Number(req.params.id) || 0, req.user.hub, req.user.org]);
    if (rows.length) await dispatch(query, rows[0].hub_id);
    changed(res, rows, 'Order cannot be delivered');
  });

  return router;
}
