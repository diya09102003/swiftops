import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useStore, isLate } from '../../context/DataContext';

export default function LiveMap() {
  const { orders, riders, busy } = useStore();
  const active = orders.filter((o) => !o.delivered);
  return (
        <MapContainer center={[26.881, 75.785]} zoom={12} className="isolate h-[320px] md:h-[500px] rounded-xl">
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors" />
          {riders.map((r) => {
            const late = active.some((o) => o.riderId === r.id && isLate(o));
            const color = late ? '#ef4444' : busy.has(r.id) ? '#f59e0b' : '#10b981';
            return <CircleMarker key={r.id} center={r.pos} radius={r.live ? 11 : 6} pathOptions={{ color, fillOpacity: 0.9 }}><Tooltip>{r.name}{r.live ? ' (live GPS)' : ''}: {late ? 'Delayed' : busy.has(r.id) ? 'On delivery' : 'Available'}</Tooltip></CircleMarker>;
          })}
        </MapContainer>
  );
}
