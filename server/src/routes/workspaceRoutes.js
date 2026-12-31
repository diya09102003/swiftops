import { Router } from 'express';
import { fail } from '../utils/http.js';
import { dispatch } from '../utils/dispatch.js';

// Sample data and reset, only inside the person's own workspace (org 0 is the shared demo)
export function workspaceRoutes(query, notify) {
  const router = Router();
  router.use((req, res, next) => (req.user.org > 0 && req.user.role === 'CITY_MANAGER' ? next() : fail(res, 403, 'Only your own workspace can do this')));

  router.post('/demo', async (req, res) => {
    const org = req.user.org;
    await query(`INSERT INTO hubs (org_id, name, lat, lng) VALUES ($1, 'Malviya Nagar', 26.853, 75.815), ($1, 'Vaishali Nagar', 26.9115, 75.743), ($1, 'C-Scheme', 26.9124, 75.8), ($1, 'Tonk Road', 26.87, 75.795) ON CONFLICT DO NOTHING`, [org]);
    const hubs = await query('SELECT id FROM hubs h WHERE org_id = $1 AND NOT EXISTS (SELECT 1 FROM riders r WHERE r.hub_id = h.id)', [org]);
    for (const { id } of hubs) {
      await query(`INSERT INTO riders (name, hub_id) VALUES ('Amit', $1), ('Ravi', $1)`, [id]);
      await query(`INSERT INTO orders (hub_id, restaurant, amount, created_at) VALUES
        ($1, 'Spice Hub', 250, now() - interval '40 minutes'), ($1, 'Pizza Point', 320, now() - interval '12 minutes'), ($1, 'Biryani House', 280, now() - interval '4 minutes')`, [id]);
      await dispatch(query, id);
    }
    notify();
    res.json({ ok: true });
  });

  router.post('/clear', async (req, res) => {
    for (const table of ['orders', 'riders']) await query(`DELETE FROM ${table} WHERE hub_id IN (SELECT id FROM hubs WHERE org_id = $1)`, [req.user.org]);
    await query('DELETE FROM hubs WHERE org_id = $1', [req.user.org]);
    notify();
    res.json({ ok: true });
  });

  return router;
}
