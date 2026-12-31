import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Tooltip, useMap } from 'react-leaflet';
import { divIcon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useStore, isLate, ZONES } from '../../context/DataContext';

const scooter = (color: string, live?: boolean) => divIcon({
  className: 'rider-pin',
  iconSize: [34, 34],
  html: `<div style="position:relative;width:34px;height:34px;font-size:28px;line-height:30px;text-align:center;filter:drop-shadow(0 2px 2px rgba(0,0,0,.45))">🛵<span style="position:absolute;left:12px;bottom:-3px;width:10px;height:10px;border-radius:50%;background:${color};border:2px solid #fff${live ? `;box-shadow:0 0 0 5px ${color}55` : ''}"></span></div>`,
});

// Moves the map to the chosen zone, or fits all zones
function Focus() {
  const map = useMap();
  const { zone, hubs } = useStore();
  const key = `${zone}:${hubs.length}`;
  useEffect(() => {
    const points = zone === 'All Jaipur' ? hubs.map((h) => ZONES[h.name]) : [ZONES[zone]].filter(Boolean);
    if (points.length) map.fitBounds(points, { maxZoom: 13, padding: [30, 30] });
  }, [key]);
  return null;
}

export default function LiveMap() {
  const { orders, riders, busy } = useStore();
  const active = orders.filter((o) => !o.delivered);
  return (
        <MapContainer center={[26.881, 75.785]} zoom={12} className="isolate h-[320px] md:h-[500px] rounded-xl">
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors" />
          <Focus />
          {riders.map((r) => {
            const late = active.some((o) => o.riderId === r.id && isLate(o));
            const color = late ? '#ef4444' : busy.has(r.id) ? '#f59e0b' : '#10b981';
            return <Marker key={r.id} position={r.pos} icon={scooter(color, r.live)}><Tooltip>{r.name}{r.live ? ' (live GPS)' : ''}: {late ? 'Delayed' : busy.has(r.id) ? 'On delivery' : 'Available'}</Tooltip></Marker>;
          })}
        </MapContainer>
  );
}
