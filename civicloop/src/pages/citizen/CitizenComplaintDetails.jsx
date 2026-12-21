import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Alert, Async, Card, PageHeader, PhotoGrid } from '../../components/ui';
import ComplaintView from '../../components/ComplaintView';

export default function CitizenComplaintDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const q = useApi(() => api.getComplaint(id), [id]);
  return (
    <>
      <PageHeader title="Complaint details" crumbs={[{ label: 'Dashboard', to: '/citizen' }, { label: 'My complaints', to: '/citizen/complaints' }, { label: id }]} />
      <Async q={q}>{(c) => {
        if (c.citizenId !== user.id) return <Alert tone="error">This complaint was reported by another citizen. You can support it from the Nearby Issues map.</Alert>;
        return <ComplaintView c={c} groupBase={null} actions={c.status === 'Resolution Submitted' ? <VerifyPanel c={c} user={user} /> : c.status === 'Reopened' ? <Alert tone="info">You reopened this complaint. The department will resume work and submit new evidence.</Alert> : null} />;
      }}</Async>
    </>
  );
}

function VerifyPanel({ c, user }) {
  const [reject, setReject] = useState(false);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const act = async (decision) => {
    setError(''); setBusy(true);
    try { await api.verifyResolution(c.id, user, { decision, comment }); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  return (
    <Card title="Is the issue fixed?">
      <div className="space-y-3">
        <p className="text-sm">The department has submitted photos as evidence. Compare them with the problem you reported.</p>
        <PhotoGrid photos={c.resolutionImages} label="Resolution photo" />
        {error && <Alert tone="error">{error}</Alert>}
        {!reject ? (
          <div className="flex flex-col gap-2">
            <button className="btn btn-success" disabled={busy} onClick={() => act('confirmed')}><ShieldCheck size={16} aria-hidden="true" /> Yes, it is fixed</button>
            <button className="btn btn-danger" disabled={busy} onClick={() => setReject(true)}>No, it is not fixed</button>
          </div>
        ) : (
          <div className="space-y-2">
            <label htmlFor="why" className="label">What is still wrong?</label>
            <textarea id="why" rows={3} className="input" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Explain why the issue is not resolved (at least 10 characters)" />
            <div className="flex gap-2">
              <button className="btn btn-danger" disabled={busy} onClick={() => act('rejected')}>Reopen complaint</button>
              <button className="btn btn-secondary" onClick={() => setReject(false)}>Back</button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
