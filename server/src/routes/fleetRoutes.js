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

  return router;
}
