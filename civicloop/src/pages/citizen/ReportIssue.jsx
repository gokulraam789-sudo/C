import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Alert, Card, Field, PageHeader, StatusBadge } from '../../components/ui';
import CameraCapture from '../../components/CameraCapture';
import { LocationPicker } from '../../components/maps';
import { fmtDistance } from '../../utils/helpers';

export default function ReportIssue() {
  const { user } = useAuth();
  const nav = useNavigate();
  const depts = useApi(() => api.getDepartments());
  const settings = useApi(() => api.getSettings());
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ defaultValues: { departmentId: '', title: '', description: '' } });
  const [photos, setPhotos] = useState([]);
  const [loc, setLoc] = useState({ lat: null, lng: null, accuracy: null, timestamp: null, address: '', source: null });
  const [exif, setExif] = useState(null);
  const [nearby, setNearby] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const departmentId = watch('departmentId');
  const radius = settings.data?.duplicateRadius ?? 100;

  // Nearby check: open complaints of the same department within the configured radius.
  useEffect(() => {
    if (loc.lat == null || !departmentId) { setNearby([]); return; }
    api.nearbyComplaints({ lat: loc.lat, lng: loc.lng, departmentId, radius, userId: user.id, openOnly: true }).then(setNearby);
  }, [loc.lat, loc.lng, departmentId, radius, user.id]);

  async function support(id) {
    setNote('');
    try { await api.supportComplaint(id, user.id); setNote(`Thank you. Your support was added to ${id}.`); setNearby((n) => n.map((x) => (x.id === id ? { ...x, supportedByMe: true, supportCount: x.supportCount + 1 } : x))); }
    catch (e) { setNote(e.message); }
  }

  async function onSubmit(d) {
    setError('');
    if (!photos.length) { setError('Please add at least one photo of the issue.'); return; }
    if (loc.lat == null) { setError('Please choose the location of the issue on the map.'); return; }
    setBusy(true);
    try {
      const c = await api.createComplaint({ citizenId: user.id, departmentId: d.departmentId, title: d.title, description: d.description, images: photos, location: loc });
      nav(`/citizen/complaints/${c.id}`, { replace: true });
    } catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Report a civic issue" subtitle="Add a photo, mark the exact spot and describe the problem." crumbs={[{ label: 'Dashboard', to: '/citizen' }, { label: 'Report an issue' }]} />
      <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-3xl space-y-4" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <Card title="1. What is the problem?">
          <div className="space-y-4">
            <Field label="Select department" htmlFor="departmentId" hint="Choose the department responsible for this issue." error={errors.departmentId?.message}>
              <select id="departmentId" className="input" {...register('departmentId', { required: 'Choose a department' })}>
                <option value="">Select a department</option>
                {(depts.data || []).filter((d) => d.active).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </Field>
            <Field label="Short title" htmlFor="title" error={errors.title?.message}>
              <input id="title" className="input" maxLength={100} placeholder="e.g. Deep pothole near bus stop" {...register('title', { required: 'Enter a short title', minLength: { value: 5, message: 'Title must be at least 5 characters' } })} />
            </Field>
            <Field label="Description" htmlFor="description" error={errors.description?.message}>
              <textarea id="description" rows={4} className="input" placeholder="What is wrong, how long has it been there, and who is affected?" {...register('description', { required: 'Describe the problem', minLength: { value: 15, message: 'Please write at least 15 characters' } })} />
            </Field>
          </div>
        </Card>
        <Card title="2. Add photos">
          <CameraCapture photos={photos} onChange={setPhotos} onExifLocation={setExif} />
          {exif && loc.source !== 'exif' && (
            <div className="mt-3"><Alert tone="info">Your photo contains location data.{' '}
              <button type="button" className="font-bold underline" onClick={() => setLoc((v) => ({ ...v, lat: exif.lat, lng: exif.lng, accuracy: null, timestamp: new Date().toISOString(), source: 'exif' }))}>Use the photo location</button></Alert></div>
          )}
        </Card>
        <Card title="3. Where is it?"><LocationPicker value={loc} onChange={setLoc} /></Card>
        {nearby.length > 0 && (
          <Card title={`Similar open complaints within ${radius} m`}>
            <p className="mb-3 text-sm text-gray-700">Someone may have reported this already. If so, add your support instead of filing a duplicate. You can still submit your own complaint.</p>
            {note && <div className="mb-3"><Alert tone="info">{note}</Alert></div>}
            <ul className="divide-y divide-gray-100">
              {nearby.map((n) => (
                <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div><p className="text-sm font-bold">{n.title}</p><p className="text-xs text-gray-600">{n.id} · {fmtDistance(n.distance)} away · {n.supportCount} affected too</p><StatusBadge status={n.status} /></div>
                  {n.isMine ? <span className="text-xs text-gray-500">Your complaint</span> : n.supportedByMe ? <span className="text-xs font-bold text-green-700">You are supporting this</span> : <button type="button" className="btn btn-secondary" onClick={() => support(n.id)}>I am affected too</button>}
                </li>
              ))}
            </ul>
          </Card>
        )}
        <Alert tone="warn">Submitting false or misleading complaints may result in the removal of your account. If your account reports 5 fake issues, your account will be removed. Please ensure that the issue you report is genuine.</Alert>
        <div className="flex justify-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => nav('/citizen')}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit complaint'}</button></div>
      </form>
    </>
  );
}
