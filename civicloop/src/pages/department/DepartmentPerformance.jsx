import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader } from '../../components/ui';
import PerformancePanel from '../../components/PerformancePanel';
import { MonthlyTrend } from '../../components/Charts';

export default function DepartmentPerformance() {
  const { user } = useAuth();
  const q = useApi(() => api.getDepartmentStats(user.departmentId), [user.departmentId]);
  return (
    <>
      <PageHeader title="Department performance" subtitle="Every number is calculated from real complaint records, using the resolution dates your department promised." crumbs={[{ label: 'Dashboard', to: '/department' }, { label: 'Performance' }]} />
      <Async q={q}>{(s) => (<div className="space-y-4"><PerformancePanel perf={s.performance} /><Card title="Reported vs resolved, last 6 months"><MonthlyTrend data={s.monthly} /></Card></div>)}</Async>
    </>
  );
}
