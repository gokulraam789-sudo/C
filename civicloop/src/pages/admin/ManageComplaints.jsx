import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader } from '../../components/ui';
import ComplaintsTable from '../../components/ComplaintsTable';
import { STATUSES } from '../../utils/helpers';

export default function ManageComplaints() {
  const [params] = useSearchParams();
  const [text, setText] = useState('');
  const [status, setStatus] = useState(params.get('status') || '');
  const [departmentId, setDept] = useState('');
  const [special, setSpecial] = useState(params.get('filter') || '');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const depts = useApi(() => api.getDepartments());
  const q = useApi(() => api.listComplaints({ q: text, status, departmentId, from, to, overdue: special === 'overdue', unaccepted: special === 'unaccepted' }), [text, status, departmentId, from, to, special]);
  return (
    <>
      <PageHeader title="Manage complaints" crumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Complaints' }]} />
      <Card pad={false}>
        <div className="grid gap-3 border-b border-gray-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1"><label htmlFor="s" className="label">Search</label><input id="s" className="input" placeholder="ID, title, place" value={text} onChange={(e) => setText(e.target.value)} /></div>
          <div><label htmlFor="st" className="label">Status</label><select id="st" className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div><label htmlFor="dp" className="label">Department</label><select id="dp" className="input" value={departmentId} onChange={(e) => setDept(e.target.value)}><option value="">All</option>{(depts.data || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
          <div><label htmlFor="sp" className="label">Attention</label><select id="sp" className="input" value={special} onChange={(e) => setSpecial(e.target.value)}><option value="">Everything</option><option value="overdue">Delayed (overdue)</option><option value="unaccepted">Awaiting acceptance</option></select></div>
          <div><label htmlFor="df" className="label">Reported from</label><input id="df" type="date" className="input" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></div>
          <div><label htmlFor="dt" className="label">Reported to</label><input id="dt" type="date" className="input" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></div>
        </div>
        <div className="p-4"><Async q={q}>{(list) => (<><p className="mb-2 text-sm text-gray-600">{list.length} complaint{list.length === 1 ? '' : 's'}</p><ComplaintsTable complaints={list} base="/admin/complaints" showDept showCitizen /></>)}</Async></div>
      </Card>
    </>
  );
}