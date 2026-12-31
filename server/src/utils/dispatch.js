// Gives each waiting order in a zone the nearest free rider, oldest order first.
// Uses live GPS when recent, otherwise the rider's simulated starting position on the map.
export async function dispatch(query, hubId) {
  const waiting = await query('SELECT id FROM orders WHERE hub_id = $1 AND rider_id IS NULL AND delivered_at IS NULL ORDER BY created_at', [hubId]);
  for (const { id } of waiting) {
    try {
      await query(`UPDATE orders SET rider_id = (
          SELECT r.id FROM riders r JOIN hubs h ON h.id = r.hub_id
          WHERE r.hub_id = orders.hub_id AND r.online AND r.id <> ALL(orders.rejected_by) AND NOT EXISTS (SELECT 1 FROM orders a WHERE a.rider_id = r.id AND a.delivered_at IS NULL)
          ORDER BY power(CASE WHEN r.seen_at > now() - interval '2 minutes' THEN r.lat - h.lat ELSE ((r.id * 37) % 25 - 12) / 1000.0 END, 2)
            + power(CASE WHEN r.seen_at > now() - interval '2 minutes' THEN r.lng - h.lng ELSE ((r.id * 53) % 25 - 12) / 1000.0 END, 2), r.id
          LIMIT 1)
        WHERE id = $1 AND rider_id IS NULL`, [id]);
    } catch (err) {
      // Another request took that rider first; the order stays waiting
      if (err.code !== '23505') throw err;
    }
  }
}
