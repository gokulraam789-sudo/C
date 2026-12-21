import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Alert, Async, Card, PageHeader } from '../../components/ui';
import ComplaintView from '../../components/ComplaintView';
import { fmtDate, isUnaccepted, wasRejected } from '../../utils/helpers';

export default function AdminComplaintDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const q = useApi(() => api.getComplaint(id), [id]);
  const depts = useApi(() => api.getDepartments());
  const settings = useApi(() => api.getSettings());
  return (
    <>
      <PageHeader title="Complaint details" crumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Complaints', to: '/admin/complaints' }, { label: id }]} />
      <Async q={q}>{(c) => (
        <ComplaintView c={c} showCitizen groupBase="/admin/complaints"
          actions={<div className="space-y-4">
            {isUnaccepted(c) && <Alert tone="warn">The department did not accept this assignment by {fmtDate(c.acceptanceDeadline)}. Wait for it or reassign the complaint.</Alert>}
            {wasRejected(c) && <Alert tone="warn">The department rejected this assignment. Please assign a different department.</Alert>}
            {c.isFake
              ? <Alert tone="warn">This complaint was confirmed as fake. It is kept only as a record and is hidden from every list, map and statistic.</Alert>
              : <AssignPanel c={c} user={user} depts={(depts.data || []).filter((d) => d.active)} />}
          </div>} />
      )}</Async>
    </>
  );
}

function AssignPanel({ c, user, depts }) {
  const [dept, setDept] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState(null);
  const locked = c.status === 'Resolved' || c.status === 'Resolution Submitted';
  const submit = async () => {
    setMsg(null);
    try { await api.assignComplaint(c.id, dept, user, note); setMsg({ tone: 'success', text: c.group ? 'Assigned. The whole duplicate group moved with it.' : 'Assigned.' }); setDept(''); setNote(''); }
    catch (e) { setMsg({ tone: 'error', text: e.message }); }
  };
  return (
    <Card title={c.departmentId ? 'Reassign complaint' : 'Assign complaint'}>
      {locked ? <p className="text-sm text-gray-700">This complaint cannot be reassigned while it is {c.status === 'Resolved' ? 'resolved' : 'awaiting citizen verification'}.</p> : (
        <div className="space-y-3">
          <p className="text-sm">Current department: <strong>{c.departmentName || 'None'}</strong></p>
          {c.group && <Alert tone="info">Reassigning moves all open complaints in group {c.group.id}.</Alert>}
          {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
          <div><label htmlFor="d" className="label">Department</label><select id="d" className="input" value={dept} onChange={(e) => setDept(e.target.value)}><option value="">Choose department</option>{depts.filter((d) => d.id !== c.departmentId).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
          <div><label htmlFor="n" className="label">Note (optional)</label><input id="n" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <button className="btn btn-primary w-full" disabled={!dept} onClick={submit}>{c.departmentId ? 'Reassign' : 'Assign'}</button>
        </div>
      )}
    </Card>
  );
}
