import { Router } from 'express';
import { fail } from '../utils/http.js';
import { dispatch } from '../utils/dispatch.js';

export function fleetRoutes(query, notify) {
  const router = Router();

  router.post('/', async (req, res) => {
    const name = String(req.body?.name ?? '').trim().slice(0, 40);
    if (!name) return fail(res, 400, 'Rider name is required');
    const [rider] = await query('INSERT INTO riders (name, hub_id) SELECT $1, id FROM hubs WHERE name = $2 AND ($3::int IS NULL OR id = $3) AND org_id = $4 RETURNING hub_id', [name, String(req.body?.zone), req.user.hub, req.user.org]);
    if (!rider) return fail(res, 409, 'You cannot add riders in this zone');
    await dispatch(query, rider.hub_id);
    notify();
    res.json({ ok: true });
  });

  // For an accident or breakdown: staff take a rider off duty and the order moves to someone else
  router.post('/:id/online', async (req, res) => {
    const online = req.body?.online === true;
    const id = Number(req.params.id) || 0;
    const [rider] = await query('UPDATE riders SET online = $1 WHERE id = $2 AND ($3::int IS NULL OR hub_id = $3) AND hub_id IN (SELECT id FROM hubs WHERE org_id = $4) RETURNING hub_id', [online, id, req.user.hub, req.user.org]);
    if (!rider) return fail(res, 404, 'Rider not found');
    if (!online) await query('UPDATE orders SET rider_id = NULL, accepted_at = NULL, picked_at = NULL WHERE rider_id = $1 AND delivered_at IS NULL', [id]);
    await dispatch(query, rider.hub_id);
    notify();
    res.json({ ok: true });
  });

  return router;
}
