import { Link } from 'react-router-dom';
import { ClipboardList, CheckCircle2, Timer, Clock } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader, StatCard, ScoreBar } from '../../components/ui';
import { StatusPie, DepartmentBars, MonthlyTrend } from '../../components/Charts';

export default function PublicDashboard() {
  const q = useApi(() => api.getPublicStats());
  return (
    <>
      <PageHeader title="Chennai civic accountability" subtitle="Live statistics on reported issues and how quickly departments resolve them. No personal information is shown." crumbs={[{ label: 'Public dashboard' }]}
        actions={<Link to="/public/map" className="btn btn-secondary">Open public map</Link>} />
      <Async q={q}>{(s) => (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Issues reported" value={s.total} icon={ClipboardList} />
            <StatCard label="Resolved" value={s.resolved} icon={CheckCircle2} tone="green" hint={`${s.total ? Math.round((s.resolved / s.total) * 100) : 0}% of all complaints`} />
            <StatCard label="Still open" value={s.open} icon={Clock} tone="amber" />
            <StatCard label="Average time to resolve" value={s.avgResolutionDays != null ? `${s.avgResolutionDays.toFixed(1)} d` : '—'} icon={Timer} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Monthly trend"><MonthlyTrend data={s.monthly} /></Card>
            <Card title="Complaints by status"><StatusPie data={s.byStatus} /></Card>
            <Card title="Complaints by department"><DepartmentBars data={s.byDepartment} /></Card>
            <Card title="Department performance" pad={false}>
              <ul className="divide-y divide-gray-100">
                {[...s.departments].sort((a, b) => b.score - a.score).map((d) => (
                  <li key={d.id} className="p-4">
                    <div className="mb-1 flex justify-between text-sm"><span className="font-bold">{d.name}</span><span className="font-bold">{d.score} / 100</span></div>
                    <ScoreBar value={d.score} />
                    <p className="mt-1 text-xs text-gray-600">{d.resolved} of {d.assigned} resolved{d.avgDays != null && ` · average ${d.avgDays.toFixed(1)} days`}</p>
                    <details className="mt-1 text-xs"><summary className="cursor-pointer font-bold text-navy">How this score is calculated</summary>
                      <ul className="mt-1 list-disc pl-5 text-gray-700">{d.metrics.map((m) => <li key={m.key}>{m.label} ({m.weight}%): {m.value}%. {m.detail}</li>)}</ul></details>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}</Async>
    </>
  );
}
