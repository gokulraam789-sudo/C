import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crosshair } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Alert, Card, PageHeader, StatusBadge } from '../../components/ui';
import { IssueMap, CHENNAI } from '../../components/maps';
import { fmtDistance } from '../../utils/helpers';

export default function NearbyMap() {
  const { user } = useAuth();
  const [pos, setPos] = useState(null);
  const [radius, setRadius] = useState(2000);
  const [msg, setMsg] = useState('');
  const [note, setNote] = useState('');
  const depts = useApi(() => api.getDepartments());
  const center = pos || CHENNAI;
  const q = useApi(() => api.nearbyComplaints({ lat: center[0], lng: center[1], radius: pos ? radius : 100000, userId: user.id }), [center[0], center[1], radius, user.id]);

  function locate() {
    setMsg('');
    if (!navigator.geolocation) return setMsg('Location is not available on this device.');
    navigator.geolocation.getCurrentPosition((p) => setPos([p.coords.latitude, p.coords.longitude]), () => setMsg('Could not get your location. Showing all of Chennai.'), { enableHighAccuracy: true, timeout: 12000 });
  }
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(''), 6000); return () => clearTimeout(t); } return undefined; }, [msg]);
  async function support(id) { try { await api.supportComplaint(id, user.id); setNote(`Your support was added to ${id}.`); } catch (e) { setNote(e.message); } }

const list = (q.data || []).filter((c) => c.status !== 'Resolved'); // resolved issues are not shown
  const popup = (c) => (c.isMine
    ? <Link className="text-xs font-bold text-navy underline" to={`/citizen/complaints/${c.id}`}>View my complaint</Link>
    : c.supportedByMe ? <p className="text-xs font-bold text-green-700">You are supporting this</p>
      : c.status !== 'Resolved' && <button className="mt-1 min-h-[36px] rounded border border-navy px-2 text-xs font-bold text-navy" onClick={() => support(c.id)}>I am affected too</button>);

  return (
    <>
      <PageHeader title="Nearby issues" subtitle="See what neighbours have reported and add your support." crumbs={[{ label: 'Dashboard', to: '/citizen' }, { label: 'Nearby issues' }]}
        actions={<><select aria-label="Search radius" className="input" value={radius} onChange={(e) => setRadius(Number(e.target.value))} disabled={!pos}>{[500, 1000, 2000, 5000].map((r) => <option key={r} value={r}>Within {fmtDistance(r)}</option>)}</select><button className="btn btn-secondary" onClick={locate}><Crosshair size={16} aria-hidden="true" /> Use my location</button></>} />
      {msg && <div className="mb-3"><Alert tone="warn">{msg}</Alert></div>}
      {note && <div className="mb-3"><Alert tone="info">{note}</Alert></div>}
      <Card><IssueMap complaints={list} departments={depts.data || []} center={center} zoom={pos ? 14 : 11} userPos={pos} renderPopup={popup} /></Card>
      <Card title={pos ? `Closest issues (${list.length})` : `All issues in Chennai (${list.length})`} className="mt-4" pad={false}>
        <ul className="divide-y divide-gray-100">
          {list.slice(0, 15).map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div><p className="text-sm font-bold">{c.title}</p><p className="text-xs text-gray-600">{c.id} · {c.departmentName}{pos && ` · ${fmtDistance(c.distance)}`} · {c.supportCount} affected too</p></div>
              <StatusBadge status={c.status} />
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
