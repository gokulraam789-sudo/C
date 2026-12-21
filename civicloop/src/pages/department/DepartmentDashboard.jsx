import { Link } from 'react-router-dom';
import { Inbox, Hammer, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader, StatCard, StatusBadge, EmptyState } from '../../components/ui';
import { MonthlyTrend } from '../../components/Charts';
import { fmtDate, isOverdue, isUnaccepted } from '../../utils/helpers';

export default function DepartmentDashboard() {
  const { user } = useAuth();
  const q = useApi(async () => {
    const [list, stats, settings, notes, depts] = await Promise.all([api.listComplaints({ departmentId: user.departmentId }), api.getDepartmentStats(user.departmentId), api.getSettings(), api.getNotifications(user.id), api.getDepartments()]);
    return { list, stats, settings, notes, dept: depts.find((d) => d.id === user.departmentId) };
  }, [user.id]);
  return (
    <Async q={q}>{({ list, stats, settings, notes, dept }) => {
     const needs = list.filter((c) => (c.status === 'Under Review' && !c.acceptedAt) || c.status === 'Reopened');
      return (
        <>
          <PageHeader title={dept?.name || 'Department'} subtitle="Your assigned complaints and what needs action today." crumbs={[{ label: 'Dashboard' }]} />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Awaiting acceptance" value={list.filter((c) => c.status === 'Under Review' && !c.acceptedAt).length} icon={Inbox} tone="amber" />
            <StatCard label="In progress" value={list.filter((c) => c.status === 'In Progress').length} icon={Hammer} />
            <StatCard label="Awaiting citizen check" value={list.filter((c) => c.status === 'Resolution Submitted').length} icon={ShieldCheck} tone="purple" />
            <StatCard label="Overdue" value={list.filter(isOverdue).length} icon={AlertTriangle} tone="red" />
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <Card title="Needs your action" pad={false}>
              {needs.length === 0 ? <EmptyState title="Nothing waiting">New assignments will appear here.</EmptyState> : (
                <ul className="divide-y divide-gray-100">
                  {needs.map((c) => (
                    <li key={c.id}><Link to={`/department/complaints/${c.id}`} className="flex min-h-[44px] items-center justify-between gap-2 p-3 hover:bg-gray-50">
                      <div><p className="text-sm font-bold">{c.title}</p><p className="text-xs text-gray-600">{c.id} · {c.expectedCompletion ? `due ${fmtDate(c.expectedCompletion)}` : `accept by ${fmtDate(c.acceptanceDeadline)}`}{isUnaccepted(c) && <span className="ml-1 font-bold text-red-700">Acceptance deadline passed</span>}</p></div>
                      <div className="text-right"><StatusBadge status={c.status} />{c.status === 'Under Review' && !c.acceptedAt && <p className="mt-1 text-xs font-bold text-amber-700">Accept or reject</p>}</div>
                    </Link></li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Your score"><p className="font-heading text-4xl font-bold text-navy">{stats.performance.score}<span className="text-lg text-gray-500"> / 100</span></p><p className="mt-1 text-sm text-gray-600">Calculated from real complaint records.</p><Link to="/department/performance" className="mt-3 inline-block text-sm font-bold text-navy underline">See how it is calculated</Link></Card>
            <Card title="Monthly trend"><MonthlyTrend data={stats.monthly} /></Card>
            <Card title="Recent alerts" pad={false}>
              {notes.length === 0 ? <EmptyState title="No alerts" /> : <ul className="divide-y divide-gray-100">{notes.slice(0, 5).map((n) => <li key={n.id} className="p-3"><Link className="text-sm font-bold hover:underline" to={`/department/complaints/${n.complaintId}`}>{n.title}</Link><p className="text-xs text-gray-600">{n.body}</p></li>)}</ul>}
            </Card>
          </div>
        </>
      );
    }}</Async>
  );
}
