import { Router } from 'express';

export function dashboardRoutes(query) {
  const router = Router();

  // hub is null for managers, so they see every zone
  router.get('/', async (req, res) => {
    const { hub, org } = req.user;
    res.json({
      hubs: await query('SELECT name, surge, lat, lng FROM hubs WHERE org_id = $2 AND ($1::int IS NULL OR id = $1) ORDER BY id', [hub, org]),
      riders: await query('SELECT r.id, r.name, r.online, h.name AS zone, h.lat, h.lng, r.lat AS "gpsLat", r.lng AS "gpsLng", COALESCE(r.seen_at > now() - interval \'2 minutes\', false) AS live FROM riders r JOIN hubs h ON h.id = r.hub_id WHERE h.org_id = $2 AND ($1::int IS NULL OR r.hub_id = $1) ORDER BY r.id', [hub, org]),
      orders: await query(`SELECT o.id, h.name AS zone, o.restaurant, o.amount, o.rider_id AS "riderId", o.delivered_at IS NOT NULL AS delivered, o.accepted_at IS NOT NULL AS accepted, o.picked_at IS NOT NULL AS picked,
        (EXTRACT(EPOCH FROM COALESCE(o.delivered_at, now()) - o.created_at) / 60)::int AS age
        FROM orders o JOIN hubs h ON h.id = o.hub_id WHERE h.org_id = $2 AND ($1::int IS NULL OR o.hub_id = $1)`, [hub, org]),
    });
  });

  return router;
}
