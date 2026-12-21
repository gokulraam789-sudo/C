import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, CircleMarker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, Loader2 } from 'lucide-react';
import { reverseGeocode } from '../services/geocode';
import { STATUS_COLORS, STATUSES, fmtDate } from '../utils/helpers';
import { StatusBadge, Alert } from './ui';

export const CHENNAI = [13.0827, 80.2707];
const TILE_URL = import.meta.env.VITE_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const ATTRIBUTION = TILE_URL.includes('maptiler') ? `&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> ${OSM}` : OSM;
const Tiles = () => <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} referrerPolicy="strict-origin-when-cross-origin" />;
const pin = L.divIcon({ className: '', html: '<div class="cl-pin"></div>', iconSize: [28, 28], iconAnchor: [14, 28] });

function Recenter({ center, zoom }) {
  const map = useMap();
  useEffect(() => { map.setView(center, zoom ?? map.getZoom()); }, [center[0], center[1]]); // eslint-disable-line
  return null;
}

/** Small read-only map showing one complaint location. */
export function MiniMap({ lat, lng, height = 200 }) {
  return (
    <div style={{ height }} className="overflow-hidden rounded border border-gray-200">
      <MapContainer center={[lat, lng]} zoom={16} scrollWheelZoom={false} style={{ height: '100%' }}>
        <Tiles /><Marker position={[lat, lng]} icon={pin} />
      </MapContainer>
    </div>
  );
}

function ClickToPlace({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/**
 * Location chooser: current location (GPS), tap-to-place, draggable marker, reverse geocoding and editable address.
 * `value` = {lat,lng,accuracy,timestamp,address,source}. `onChange` works like a React setState.
 */
export function LocationPicker({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [geoBusy, setGeoBusy] = useState(false);
  const edited = useRef(false);

  const place = (lat, lng, extra = {}) => {
    edited.current = false;
    onChange((v) => ({ ...v, lat, lng, accuracy: null, timestamp: new Date().toISOString(), source: 'manual', ...extra }));
  };

  // Debounced, cached reverse geocoding (the service also limits to ~1 request/second).
  useEffect(() => {
    if (value.lat == null) return undefined;
    let live = true;
    const t = setTimeout(async () => {
      if (edited.current) return;
      setGeoBusy(true);
      try {
        const address = await reverseGeocode(value.lat, value.lng);
        if (live && !edited.current && address) onChange((v) => ({ ...v, address }));
      } catch { /* the person can type the address instead */ }
      if (live) setGeoBusy(false);
    }, 900);
    return () => { live = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.lat, value.lng]);

  function useGps() {
    setMsg('');
    if (!navigator.geolocation) { setMsg('Location is not available on this device. Tap the map to place the pin.'); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setBusy(false); place(p.coords.latitude, p.coords.longitude, { accuracy: Math.round(p.coords.accuracy), timestamp: new Date(p.timestamp).toISOString(), source: 'gps' }); },
      (err) => { setBusy(false); setMsg(err.code === 1 ? 'Location permission was denied. Allow it in your browser, or tap the map to place the pin.' : 'Could not get your location. Tap the map to place the pin.'); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }
  const has = value.lat != null;
  const center = has ? [value.lat, value.lng] : CHENNAI;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={useGps} disabled={busy} className="btn btn-secondary">
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Crosshair size={16} aria-hidden="true" />} Use my current location
        </button>
        <span className="text-xs text-gray-600">or tap the map / drag the pin to correct it</span>
      </div>
      {msg && <Alert tone="warn">{msg}</Alert>}
      {value.source === 'gps' && value.accuracy > 50 && (
        <Alert tone="warn">GPS accuracy is about {value.accuracy} m, which is weak. Move the pin to the exact spot on the map.</Alert>
      )}
      <div className="h-72 overflow-hidden rounded border border-gray-200">
        <MapContainer center={center} zoom={has ? 17 : 11} style={{ height: '100%' }}>
          <Tiles />
          <ClickToPlace onPick={(lat, lng) => place(lat, lng)} />
          {has && (
            <>
              <Recenter center={center} zoom={value.source === 'manual' ? undefined : 17} />
              <Marker position={center} icon={pin} draggable eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); place(p.lat, p.lng); } }} />
            </>
          )}
        </MapContainer>
      </div>
      {has && (
        <p className="text-xs text-gray-600">
          Coordinates: {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
          {value.accuracy != null && ` · GPS accuracy ±${value.accuracy} m`}
          {value.timestamp && ` · captured ${new Date(value.timestamp).toLocaleTimeString('en-IN')}`}
          {value.source === 'exif' && ' · from photo location data'}
        </p>
      )}
      <div>
        <label htmlFor="loc-address" className="label">Address / landmark {geoBusy && <span className="font-normal text-gray-500">(looking up…)</span>}</label>
        <input id="loc-address" className="input" value={value.address || ''} placeholder="Street, area, landmark"
          onChange={(e) => { edited.current = true; onChange((v) => ({ ...v, address: e.target.value })); }} />
      </div>
    </div>
  );
}

/** Map of complaints with status-coloured markers, filters and popups. Used by citizen and public maps. */
// Resolved issues are not shown on the maps
const MAP_STATUSES = STATUSES.filter((s) => s !== 'Resolved');

export function IssueMap({ complaints, height = 480, center = CHENNAI, zoom = 11, departments = [], renderPopup, filters = true, userPos }) {
  const [cat, setCat] = useState('');
  const [status, setStatus] = useState('');
  const shown = complaints.filter((c) => c.status !== 'Resolved' && (!cat || c.departmentId === cat) && (!status || c.status === status));  return (
    <div>
      {filters && (
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="mf-cat" className="label">Department</label>
            <select id="mf-cat" className="input" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">All departments</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="mf-status" className="label">Status</label>
            <select id="mf-status" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
                {MAP_STATUSES.map((s) => <option key={s}>{s}
              </option>)}
            </select>
          </div>
          <p className="pb-3 text-sm text-gray-600">{shown.length} issue{shown.length === 1 ? '' : 's'} shown</p>
        </div>
      )}
      <div style={{ height }} className="overflow-hidden rounded border border-gray-200">
        <MapContainer center={center} zoom={zoom} style={{ height: '100%' }}>
          <Tiles />
          <Recenter center={center} />
          {userPos && <CircleMarker center={userPos} radius={7} pathOptions={{ color: '#fff', weight: 2, fillColor: '#111827', fillOpacity: 1 }}><Popup>You are here</Popup></CircleMarker>}
          {shown.map((c) => (
            <CircleMarker key={c.id} center={[c.lat, c.lng]} radius={9} pathOptions={{ color: '#fff', weight: 2, fillColor: STATUS_COLORS[c.status], fillOpacity: 0.95 }}>
              <Popup>
                <div className="min-w-[200px] space-y-1 text-sm">
                  <p className="text-xs font-bold text-navy">{c.id}</p>
                  <p className="font-bold">{c.title}</p>
                  <p className="text-xs text-gray-600">{c.departmentName} · {fmtDate(c.createdAt)}</p>
                  <StatusBadge status={c.status} />
                  <p className="text-xs">{c.supportCount} affected too</p>
                  {renderPopup && renderPopup(c)}
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Map legend">
        {MAP_STATUSES.map((s) => (
          <li key={s} className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-full" style={{ background: STATUS_COLORS[s] }} aria-hidden="true" />{s}</li>
        ))}
      </ul>
    </div>
  );
}
