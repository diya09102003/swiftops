import { Router } from 'express';
import { fail } from '../utils/http.js';

export function hubRoutes(query, notify) {
  const router = Router();

  // Adds a delivery zone anywhere in India, located with OpenStreetMap search
  router.post('/', async (req, res) => {
    if (req.user.role !== 'CITY_MANAGER') return fail(res, 403, 'Only City Managers can add zones');
    const name = String(req.body?.name ?? '').trim().slice(0, 60);
    if (!name.includes(',')) return fail(res, 400, 'Type the area and city, like: Andheri, Mumbai');
    // An area picked from the list already has its location
    let place = req.body?.lat && req.body?.lng ? { lat: req.body.lat, lon: req.body.lng } : undefined;
    if (place && !(Math.abs(place.lat) <= 90 && Math.abs(place.lon) <= 180)) return fail(res, 400, 'Invalid location');
    if (!place) {
    try {
      const found = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(name)}`,
        { headers: { 'User-Agent': 'SwiftOps/1.0 (portfolio project)' }, signal: AbortSignal.timeout(8000) });
      if (!found.ok) throw new Error();
      [place] = await found.json();
    } catch { return fail(res, 502, 'Place search is busy. Try again in a minute.'); }
    if (!place) return fail(res, 404, 'Place not found in India. Check the spelling.');
    }
    const rows = await query('INSERT INTO hubs (name, lat, lng, org_id) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING id', [name, Number(place.lat), Number(place.lon), req.user.org]);
    if (!rows.length) return fail(res, 409, 'This zone already exists');
    notify();
    res.json({ ok: true });
  });

  router.post('/surge', async (req, res) => {
    if (req.user.role !== 'CITY_MANAGER') return fail(res, 403, 'Only City Managers can change surge');
    const surge = Number(req.body?.surge);
    if (!(surge >= 1 && surge <= 2)) return fail(res, 400, 'Surge must be between 1 and 2');
    const rows = await query('UPDATE hubs SET surge = $1 WHERE name = $2 AND org_id = $3 RETURNING id', [surge, String(req.body?.zone), req.user.org]);
    if (!rows.length) return fail(res, 404, 'Zone not found');
    notify();
    res.json({ ok: true });
  });

  return router;
}
