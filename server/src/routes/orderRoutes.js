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
    const rows = await query(`INSERT INTO orders (hub_id, restaurant, amount) SELECT id, 'Spice Hub', round(250 * surge::numeric)::int FROM hubs
      WHERE name = $1 AND ($2::int IS NULL OR id = $2) RETURNING hub_id`, [String(req.body?.zone), req.user.hub]);
    if (rows.length) await dispatch(query, rows[0].hub_id);
    changed(res, rows, 'You cannot create orders in this zone');
  });

  router.post('/:id/assign', async (req, res) => {
    try {
      changed(res, await query(`UPDATE orders o SET rider_id = r.id FROM riders r WHERE o.id = $1 AND r.id = $2 AND r.hub_id = o.hub_id
        AND o.delivered_at IS NULL AND ($3::int IS NULL OR o.hub_id = $3) AND o.rider_id IS NOT DISTINCT FROM $4::int RETURNING o.id`, [Number(req.params.id) || 0, Number(req.body?.riderId) || 0, req.user.hub, req.body?.expectedRiderId ?? null]), 'Order was already changed or assignment is not allowed. Check the current rider.');
    } catch (err) {
      if (err.code !== '23505') throw err;
      fail(res, 409, 'Rider already has an active order');
    }
  });

  router.post('/:id/deliver', async (req, res) => {
    const rows = await query(`UPDATE orders SET delivered_at = now() WHERE id = $1 AND rider_id IS NOT NULL AND delivered_at IS NULL
      AND ($2::int IS NULL OR hub_id = $2) RETURNING hub_id`, [Number(req.params.id) || 0, req.user.hub]);
    if (rows.length) await dispatch(query, rows[0].hub_id);
    changed(res, rows, 'Order cannot be delivered');
  });

  return router;
}
