import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { SECRET } from '../config/env.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { fail } from '../utils/http.js';
import { dispatch } from '../utils/dispatch.js';

export function riderRoutes(query, notify) {
  const router = Router();

  // Staff create a private link for a rider in their own zone
  router.post('/:id/link', requireAuth, async (req, res) => {
    // A new link raises the version, which cancels every older link for this rider
    const [rider] = await query('UPDATE riders SET link_version = link_version + 1 WHERE id = $1 AND ($2::int IS NULL OR hub_id = $2) AND hub_id IN (SELECT id FROM hubs WHERE org_id = $3) RETURNING id, link_version', [Number(req.params.id) || 0, req.user.hub, req.user.org]);
    if (!rider) return fail(res, 404, 'Rider not found');
    res.json({ token: jwt.sign({ role: 'RIDER', rider: rider.id, v: rider.link_version }, SECRET, { expiresIn: '30d' }) });
  });

  router.use(async (req, res, next) => {
    try {
      req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
      if (req.user.role !== 'RIDER') throw new Error();
      const [current] = await query('SELECT 1 AS ok FROM riders WHERE id = $1 AND link_version = $2', [req.user.rider, req.user.v]);
      if (!current) throw new Error();
      next();
    } catch {
      fail(res, 401, 'This rider link is invalid or expired');
    }
  });

  router.get('/me', async (req, res) => {
    const [rider] = await query('SELECT name, online FROM riders WHERE id = $1', [req.user.rider]);
    const [order] = await query('SELECT o.id, o.restaurant, o.amount, h.name AS zone, o.picked_at IS NOT NULL AS picked, o.accepted_at IS NOT NULL AS accepted FROM orders o JOIN hubs h ON h.id = o.hub_id WHERE o.rider_id = $1 AND o.delivered_at IS NULL', [req.user.rider]);
    res.json({ name: rider.name, online: rider.online, order: order ?? null });
  });

  router.post('/accept', async (req, res) => {
    await query('UPDATE orders SET accepted_at = now() WHERE rider_id = $1 AND delivered_at IS NULL', [req.user.rider]);
    notify();
    res.json({ ok: true });
  });

  router.post('/reject', async (req, res) => {
    const rows = await query('UPDATE orders SET rider_id = NULL, rejected_by = array_append(rejected_by, $1::int) WHERE rider_id = $1 AND delivered_at IS NULL AND accepted_at IS NULL AND picked_at IS NULL RETURNING hub_id', [req.user.rider]);
    if (rows.length) await dispatch(query, rows[0].hub_id);
    notify();
    res.json({ ok: true });
  });

  router.post('/online', async (req, res) => {
    const online = req.body?.online === true;
    if (!online && (await query('SELECT 1 FROM orders WHERE rider_id = $1 AND delivered_at IS NULL AND picked_at IS NOT NULL', [req.user.rider])).length)
      return fail(res, 409, 'Deliver the picked order first, or ask your supervisor.');
    const [rider] = await query('UPDATE riders SET online = $1 WHERE id = $2 RETURNING hub_id', [online, req.user.rider]);
    if (!online) await query('UPDATE orders SET rider_id = NULL, accepted_at = NULL WHERE rider_id = $1 AND delivered_at IS NULL', [req.user.rider]);
    await dispatch(query, rider.hub_id);
    notify();
    res.json({ ok: true });
  });

  router.post('/location', async (req, res) => {
    const { lat, lng } = req.body ?? {};
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return fail(res, 400, 'Invalid location');
    await query('UPDATE riders SET lat = $1, lng = $2, seen_at = now() WHERE id = $3', [lat, lng, req.user.rider]);
    notify();
    res.json({ ok: true });
  });

  router.post('/pickup', async (req, res) => {
    await query('UPDATE orders SET picked_at = now() WHERE rider_id = $1 AND delivered_at IS NULL AND picked_at IS NULL', [req.user.rider]);
    notify();
    res.json({ ok: true });
  });

  router.post('/deliver', async (req, res) => {
    const rows = await query('UPDATE orders SET delivered_at = now() WHERE rider_id = $1 AND delivered_at IS NULL AND picked_at IS NOT NULL RETURNING hub_id', [req.user.rider]);
    if (rows.length) await dispatch(query, rows[0].hub_id);
    notify();
    res.json({ ok: true });
  });

  return router;
}
