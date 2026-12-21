import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Alert, Async, Card, PageHeader } from '../../components/ui';
import ComplaintView from '../../components/ComplaintView';
import CameraCapture from '../../components/CameraCapture';
import { DAY, fmtDate, isUnaccepted } from '../../utils/helpers';

export default function DepartmentComplaintDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const q = useApi(() => api.getComplaint(id), [id]);
  return (
    <>
      <PageHeader title="Complaint details" crumbs={[{ label: 'Dashboard', to: '/department' }, { label: 'Complaints', to: '/department/complaints' }, { label: id }]} />
      <Async q={q}>{(c) => c.departmentId !== user.departmentId
        ? <Alert tone="error">This complaint is not assigned to your department.</Alert>
        : <ComplaintView c={c} groupBase="/department/complaints" actions={<Actions c={c} user={user} />} />}
      </Async>
    </>
  );
}

function Actions({ c, user }) {
  const [error, setError] = useState('');
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const [days, setDays] = useState('');
  const [photos, setPhotos] = useState([]);
  const [resNote, setResNote] = useState('');
  const [ok, setOk] = useState('');
  const run = (fn, msg = '') => async () => { setError(''); setOk(''); try { await fn(); if (msg) setOk(msg); } catch (e) { setError(e.message); } };

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      {ok && <Alert tone="success">{ok}</Alert>}

      {c.status === 'Under Review' && !c.acceptedAt && (
        <Card title="New complaint to review">
          <p className="mb-3 text-sm">Accept this complaint and start work on it, or reject it with a reason so the administrator can assign it again.</p>
          <p className="mb-3 text-sm font-bold">{isUnaccepted(c) ? 'The acceptance deadline has passed and the administrator has been alerted.' : `Please accept by ${fmtDate(c.acceptanceDeadline)}.`}</p>
          {!rejecting ? (
            <div className="space-y-3">
              <div className="max-w-xs">
                <label htmlFor="rd" className="label">Days needed to resolve this issue (1 to 15)</label>
                <input id="rd" type="number" min={1} max={15} className="input" value={days} onChange={(e) => setDays(e.target.value)} />
                {Number(days) >= 1 && Number(days) <= 15 && <p className="mt-1 text-xs text-gray-700">Expected completion: <b>{fmtDate(new Date(Date.now() + Number(days) * DAY).toISOString())}</b>. This promise cannot be changed after you accept.</p>}
              </div>
              <div className="flex gap-2"><button className="btn btn-primary" onClick={run(() => api.acceptAssignment(c.id, user, days))}>Accept and start work</button><button className="btn btn-danger" onClick={() => setRejecting(true)}>Reject</button></div>
            </div>
          ) : (
            <div className="space-y-2"><label htmlFor="rr" className="label">Reason for rejecting</label><textarea id="rr" rows={3} className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
              <div className="flex gap-2"><button className="btn btn-danger" onClick={run(() => api.rejectAssignment(c.id, user, reason))}>Reject assignment</button><button className="btn btn-secondary" onClick={() => setRejecting(false)}>Back</button></div></div>
          )}
        </Card>
      )}

      {c.status === 'Reopened' && (
        <Card title="Complaint reopened by citizen">
          <p className="mb-3 text-sm">The citizen rejected the earlier fix. Review their explanation in the history and resume work.</p>
          <button className="btn btn-primary" onClick={run(() => api.startWork(c.id, user))}>Resume work</button>
        </Card>
      )}

      {c.status === 'In Progress' && (
        <>
          <Card title="Add progress note">
            <label htmlFor="pn" className="label">Note for the citizen</label>
            <textarea id="pn" rows={3} className="input" value={note} onChange={(e) => setNote(e.target.value)} />
            <button className="btn btn-secondary mt-2" onClick={run(async () => { await api.addProgressNote(c.id, user, note); setNote(''); }, 'Progress note added.')}>Add note</button>
          </Card>
          <Card title="Submit resolution">
            <p className="mb-3 text-sm">Upload photos of the completed work. The citizen will then verify the fix.</p>
            <CameraCapture photos={photos} onChange={setPhotos} label="Resolution photos" />
            <label htmlFor="rn" className="label mt-3">Note (optional)</label>
            <textarea id="rn" rows={2} className="input" value={resNote} onChange={(e) => setResNote(e.target.value)} />
            <button className="btn btn-success mt-3" onClick={run(() => api.submitResolution(c.id, user, { note: resNote, images: photos }))}>Submit for citizen verification</button>
          </Card>
        </>
      )}
      {c.status === 'Resolution Submitted' && <Alert tone="info">Waiting for the citizen to verify the fix.</Alert>}
      {c.status === 'Resolved' && <Alert tone="success">Confirmed as resolved by the citizen.</Alert>}
      {c.status !== 'Resolved' && <FakeReportCard c={c} />}
    </div>
  );
}


const DECISION_TEXT = {
  pending: ['info', 'Reported as fake. Waiting for the administrator to review it.'],
  confirmed: ['warn', 'The administrator reviewed your report and confirmed that this complaint is fake.'],
  not_fake: ['success', 'The administrator reviewed your report and decided that this complaint is genuine.'],
};

function FakeReportCard({ c }) {
  const q = useApi(() => api.getMyFakeReport(c.id), [c.id]);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  async function submit() {
    setError('');
    try { await api.reportFake(c.id, reason); setOpen(false); setReason(''); } catch (e) { setError(e.message); }
  }
  const r = q.data;
  return (
    <Card title="Report this complaint">
      {r ? (
        <div className="space-y-2">
          <Alert tone={DECISION_TEXT[r.decision][0]}>{DECISION_TEXT[r.decision][1]}</Alert>
          <p className="text-xs text-gray-600">Your reason: {r.reason}</p>
          {r.adminNote && <p className="text-xs text-gray-600">Administrator note: {r.adminNote}</p>}
        </div>
      ) : !open ? (
        <>
          <p className="mb-3 text-sm">If you believe this issue does not exist, report it so the administrator can review it. You can keep working on the complaint meanwhile.</p>
          <button className="btn btn-danger" onClick={() => setOpen(true)}>Report as fake</button>
        </>
      ) : (
        <div className="space-y-2">
          <Alert tone="warn">Misusing this report feature may result in the removal of your account. Please ensure that your report is genuine and supported by a valid reason. If your account flags 7 genuine complaints as fake, your account will be removed.</Alert>
          {error && <Alert tone="error">{error}</Alert>}
          <label htmlFor="fr" className="label">Why do you think this complaint is fake?</label>
          <textarea id="fr" rows={3} className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2"><button className="btn btn-danger" onClick={submit}>Send report</button><button className="btn btn-secondary" onClick={() => { setOpen(false); setError(''); }}>Cancel</button></div>
        </div>
      )}
    </Card>
  );
}