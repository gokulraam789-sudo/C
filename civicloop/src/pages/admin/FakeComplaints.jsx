import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Alert, Async, Card, PageHeader, PhotoGrid, StatusBadge } from '../../components/ui';
import { fmtDateTime } from '../../utils/helpers';

const FILTERS = { pending: 'Waiting for review', confirmed: 'Confirmed fake', not_fake: 'Not fake', '': 'All reports' };

export default function FakeComplaints() {
  const q = useApi(() => api.getFakeReports());
  const [filter, setFilter] = useState('pending');
  return (
    <>
      <PageHeader title="Fake complaints" subtitle="Complaints that departments believe are fake. Review each one and decide whether it is fake or genuine." crumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Fake complaints' }]} />
      <Async q={q}>{(list) => {
        const count = (d) => list.filter((r) => r.decision === d).length;
        const rows = list.filter((r) => !filter || r.decision === filter);
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter reports">
              {Object.entries(FILTERS).map(([k, label]) => (
                <button key={k || 'all'} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={`btn ${filter === k ? 'btn-primary' : 'btn-secondary'}`}>
                  {label}{k ? ` (${count(k)})` : ` (${list.length})`}
                </button>
              ))}
            </div>
            {rows.length === 0 && <Card><p className="text-sm text-gray-600">No reports in this list.</p></Card>}
            {rows.map((r) => <ReportCard key={r.id} r={r} />)}
          </div>
        );
      }}</Async>
    </>
  );
}

function ReportCard({ r }) {
  const c = r.complaint;
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  async function decide(decision) {
    setError('');
    try { await api.reviewFakeReport(r.id, decision, note); } catch (e) { setError(e.message); }
  }
  return (
    <Card title={`${c.id} · ${c.title}`} actions={<div className="flex items-center gap-2">{c.isFake && <span className="rounded border border-red-700 bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">Fake</span>}<StatusBadge status={c.status} /></div>}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2 text-sm">
          <p className="font-bold text-navy">The complaint</p>
          <p>{c.description}</p>
          <p className="text-xs text-gray-600">{c.departmentName} · {c.address || 'Chennai'} · reported by {c.citizenName} on {fmtDateTime(c.createdAt)}</p>
          <PhotoGrid photos={c.images} label="Issue photo" />
          <Link className="text-xs font-bold text-navy underline" to={`/admin/complaints/${c.id}`}>Open full complaint details</Link>
        </div>
        <div className="space-y-3 text-sm">
          <p className="font-bold text-navy">The department's report</p>
          <p className="text-xs text-gray-600">{r.departmentName} · {r.reportedByName} · {fmtDateTime(r.at)}</p>
          <p className="rounded border border-gray-200 bg-gray-50 p-3">{r.reason}</p>
          {error && <Alert tone="error">{error}</Alert>}
          {r.decision === 'pending' ? (
            <div className="space-y-2">
              <p className="text-xs text-gray-600">Only administrators see this. This month, the citizen has {r.citizenFakeThisMonth} confirmed fake complaint(s) (limit {r.citizenLimit}) and this department user has {r.deptWrongThisMonth} report(s) marked not fake (limit {r.deptLimit}). Reaching a limit removes that account.</p>
              <p className="text-xs text-gray-600">Confirming as fake removes the complaint from every list, the dashboards and the maps. The record is kept here with a Fake label.</p>
              <label htmlFor={`n-${r.id}`} className="label">Your note (optional)</label>
              <textarea id={`n-${r.id}`} rows={2} className="input" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-danger" onClick={() => decide('confirmed')}>Confirm as fake</button>
                <button className="btn btn-secondary" onClick={() => decide('not_fake')}>Not fake</button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Alert tone={r.decision === 'confirmed' ? 'warn' : 'success'}>
                {r.decision === 'confirmed' ? 'Confirmed as fake' : 'Decided: not fake'} by {r.reviewedByName} on {fmtDateTime(r.reviewedAt)}.{r.adminNote && ` Note: ${r.adminNote}`}
              </Alert>
              {r.accountRemoved === 'citizen' && <Alert tone="error">The citizen's account was removed because it reached the monthly limit of fake complaints.</Alert>}
              {r.accountRemoved === 'department' && <Alert tone="error">The department user's account was removed because it reached the monthly limit of wrongly reported complaints.</Alert>}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}