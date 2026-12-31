import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const OSM = 'https://nominatim.openstreetmap.org';
type Point = [number, number];

function Pick({ point, onPick }: { point?: Point; onPick: (p: Point) => void }) {
  const map = useMap();
  useMapEvents({ click: (e) => onPick([e.latlng.lat, e.latlng.lng]) });
  useEffect(() => { if (point) map.setView(point, Math.max(map.getZoom(), 13)); }, [point?.[0], point?.[1]]);
  return point ? <CircleMarker center={point} radius={12} pathOptions={{ color: '#FC8019', fillOpacity: 0.6 }} /> : null;
}

export default function ZonePicker() {
  const [query, setQuery] = useState('');
  const [point, setPoint] = useState<Point>();
  const [name, setName] = useState('');
  const [note, setNote] = useState('Search a place, or tap on the map.');

  // Moves the pin and fills "Area, City" from the map
  async function choose(p: Point) {
    setPoint(p); setName(''); setNote('Finding the area name…');
    try {
      const res = await fetch(`${OSM}/reverse?format=json&zoom=16&accept-language=en&lat=${p[0]}&lon=${p[1]}`);
      const { address: a = {} } = await res.json();
      if (a.country_code && a.country_code !== 'in') { setPoint(undefined); return setNote('Choose a place in India.'); }
      const area = a.suburb ?? a.neighbourhood ?? a.quarter ?? a.village ?? a.road ?? '';
      const city = a.city ?? a.town ?? a.state_district ?? a.county ?? a.state ?? '';
      setName(area && city ? `${area}, ${city}` : '');
      setNote(area && city ? 'You can edit the name before saving.' : 'Type the name as: Area, City');
    } catch { setNote('Type the name as: Area, City'); }
  }

  async function search() {
    if (!query.trim()) return;
    setNote('Searching…');
    try {
      const res = await fetch(`${OSM}/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`);
      const [found] = await res.json();
      if (found) await choose([Number(found.lat), Number(found.lon)]);
      else setNote('Place not found. Try adding the city name.');
    } catch { setNote('Search is busy. Tap on the map instead.'); }
  }

  const locate = () => {
    setNote('Getting your location…');
    navigator.geolocation.getCurrentPosition((g) => choose([g.coords.latitude, g.coords.longitude]), () => setNote('Location not allowed. Search or tap the map.'), { timeout: 10000 });
  };

  return (
    <>
      <div className="flex gap-2">
        <input className="field min-w-0" placeholder="Search area or city" value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } }} />
        <button type="button" className="ghost !w-auto" onClick={search}>Search</button>
      </div>
      <button type="button" className="ghost" onClick={locate}>📍 Use my location</button>
      <MapContainer center={[22.9, 79]} zoom={4} className="isolate h-56 rounded-xl">
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors" />
        <Pick point={point} onPick={choose} />
      </MapContainer>
      <p role="status" className="text-xs text-slate-400">{note}</p>
      <input className="field" name="name" placeholder="Zone name (Area, City)" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} required />
      <input type="hidden" name="lat" value={point?.[0] ?? ''} />
      <input type="hidden" name="lng" value={point?.[1] ?? ''} />
    </>
  );
}
