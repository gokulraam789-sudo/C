import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader } from '../../components/ui';
import ComplaintsTable from '../../components/ComplaintsTable';
import { STATUSES } from '../../utils/helpers';

export default function DepartmentComplaints() {
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  const [text, setText] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const q = useApi(() => api.listComplaints({ departmentId: user.departmentId, status, from, to, q: text }), [user.departmentId, status, from, to, text]);
  return (
    <>
      <PageHeader title="Assigned complaints" crumbs={[{ label: 'Dashboard', to: '/department' }, { label: 'Complaints' }]} />
      <Card pad={false}>
        <div className="flex flex-wrap gap-3 border-b border-gray-200 p-4">
          <div className="min-w-[200px] flex-1"><label htmlFor="s" className="label">Search</label><input id="s" className="input" placeholder="Complaint ID, title or place" value={text} onChange={(e) => setText(e.target.value)} /></div>
          <div><label htmlFor="st" className="label">Status</label><select id="st" className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div><label htmlFor="df" className="label">Reported from</label><input id="df" type="date" className="input" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><label htmlFor="dt" className="label">Reported to</label><input id="dt" type="date" className="input" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></div>
        </div>
        <div className="p-4"><Async q={q}>{(list) => <ComplaintsTable complaints={list} base="/department/complaints" showCitizen={false} />}</Async></div>
      </Card>
    </>
  );
}