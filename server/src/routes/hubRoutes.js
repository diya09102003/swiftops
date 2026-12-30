import { Router } from 'express';
import { fail } from '../utils/http.js';

export function hubRoutes(query, notify) {
  const router = Router();

  router.post('/surge', async (req, res) => {
    if (req.user.role !== 'CITY_MANAGER') return fail(res, 403, 'Only City Managers can change surge');
    const surge = Number(req.body?.surge);
    if (!(surge >= 1 && surge <= 2)) return fail(res, 400, 'Surge must be between 1 and 2');
    const rows = await query('UPDATE hubs SET surge = $1 WHERE name = $2 RETURNING id', [surge, String(req.body?.zone)]);
    if (!rows.length) return fail(res, 404, 'Zone not found');
    notify();
    res.json({ ok: true });
  });

  return router;
}
