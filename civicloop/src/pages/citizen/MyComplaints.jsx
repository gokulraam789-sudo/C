import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader } from '../../components/ui';
import ComplaintsTable from '../../components/ComplaintsTable';
import { STATUSES } from '../../utils/helpers';

export default function MyComplaints() {
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  const [text, setText] = useState('');
  const q = useApi(() => api.listComplaints({ citizenId: user.id, status, q: text }), [user.id, status, text]);
  return (
    <>
      <PageHeader title="My complaints" crumbs={[{ label: 'Dashboard', to: '/citizen' }, { label: 'My complaints' }]}
        actions={<Link to="/citizen/report" className="btn btn-primary"><FilePlus size={16} aria-hidden="true" /> Report an issue</Link>} />
      <Card pad={false}>
        <div className="flex flex-wrap gap-3 border-b border-gray-200 p-4">
          <div className="min-w-[200px] flex-1"><label htmlFor="s" className="label">Search</label><input id="s" className="input" placeholder="Complaint ID, title or place" value={text} onChange={(e) => setText(e.target.value)} /></div>
          <div><label htmlFor="st" className="label">Status</label>
            <select id="st" className="input" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        </div>
        <div className="p-4"><Async q={q}>{(list) => <ComplaintsTable complaints={list} base="/citizen/complaints" />}</Async></div>
      </Card>
    </>
  );
}
