import { Link } from 'react-router-dom';
import { ClipboardList, CheckCircle2, AlertTriangle, Clock, XCircle, Users, Building2, UserCog, ShieldCheck } from 'lucide-react';import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader, StatCard, ScoreBar } from '../../components/ui';
import { fmtDate } from '../../utils/helpers';
import { StatusPie, DepartmentBars, DeptScoreBars } from '../../components/Charts';

export default function AdminOverview() {
  const q = useApi(() => api.getAdminStats());
  const waiting = useApi(() => api.listComplaints({ unaccepted: true }));
  return (
    <>
      <PageHeader title="Administration overview" subtitle="City-wide complaint status and department performance." crumbs={[{ label: 'Overview' }]} />
      <Async q={q}>{(s) => (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <StatCard label="Total complaints" value={s.total} icon={ClipboardList} />
            <StatCard label="Resolved" value={s.resolved} icon={CheckCircle2} tone="green" />
            <StatCard label="Overdue" value={s.overdue} icon={AlertTriangle} tone="red" hint="Past the date the department promised" />
            <StatCard label="Awaiting Acceptance" value={s.unaccepted} icon={Clock} tone="amber" hint="Past acceptance deadline" />
            <StatCard label="Rejected assignments" value={s.rejected} icon={XCircle} tone="red" hint="Back to Submitted" />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Citizens" value={s.accounts.citizens} icon={Users} />
            <StatCard label="Departments" value={s.accounts.departments} icon={Building2} />
            <StatCard label="Department accounts" value={s.accounts.departmentUsers} icon={UserCog} />
            <StatCard label="Admin accounts" value={s.accounts.admins} icon={ShieldCheck} />
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link className="btn btn-secondary" to="/admin/complaints?filter=unaccepted">Review awaiting acceptance</Link>
            <Link className="btn btn-secondary" to="/admin/complaints?filter=overdue">Review delayed</Link>
            <Link className="btn btn-secondary" to="/admin/complaints?status=Submitted">Review unassigned</Link>
          </div>
          <Card title="Awaiting Acceptance" pad={false}>
            <Async q={waiting}>{(list) => list.length === 0 ? (
              <p className="p-4 text-sm text-gray-600">No assignments are waiting past their acceptance deadline.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {list.map((c) => (
                  <li key={c.id}><Link to={`/admin/complaints/${c.id}`} className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 p-3 hover:bg-gray-50">
                    <div><p className="text-sm font-bold">{c.title}</p><p className="text-xs text-gray-600">{c.id} · {c.departmentName}</p></div>
                    <p className="text-xs font-bold text-amber-700">Accept-by date {fmtDate(c.acceptanceDeadline)} passed {Math.max(1, Math.floor((Date.now() - new Date(c.acceptanceDeadline).getTime()) / 86400000))} day(s) ago</p>
                  </Link></li>
                ))}
              </ul>
            )}</Async>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Complaints by status"><StatusPie data={s.byStatus} /></Card>
            <Card title="Complaints by department"><DepartmentBars data={s.byDepartment} /></Card>
            <Card title="Department scores"><DeptScoreBars data={s.departments} /></Card>
            <Card title="Department scoreboard" pad={false}>
              <ul className="divide-y divide-gray-100">
                {[...s.departments].sort((a, b) => b.score - a.score).map((d) => (
                  <li key={d.id} className="p-3"><div className="mb-1 flex justify-between text-sm"><span className="font-bold">{d.name}</span><span>{d.score}/100</span></div><ScoreBar value={d.score} /><p className="mt-1 text-xs text-gray-600">{d.resolved} of {d.assigned} resolved</p></li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}</Async>
    </>
  );
}