import { Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, EmptyState, PageHeader, StatusBadge } from '../../components/ui';
import { fmtDate, fmtDistance, isOverdue, isUnaccepted } from '../../utils/helpers';

export default function NearbyComplaints() {
  const q = useApi(() => api.getNearbyGroups());
  return (
    <>
      <PageHeader title="Nearby complaints" subtitle="Your open complaints that were reported close to each other are grouped here, so one visit can cover several of them." crumbs={[{ label: 'Dashboard', to: '/department' }, { label: 'Nearby complaints' }]} />
      <Async q={q}>{({ radius, groups, grouped }) => (
        <div className="space-y-4">
          <p className="text-sm text-gray-700">
            Open complaints of your department that are within <b>{radius} m</b> of each other are shown together. {groups.length} group{groups.length === 1 ? '' : 's'}, {grouped} complaints in total.
          </p>
          {groups.length === 0 ? (
            <Card><EmptyState title="No nearby complaints">When two or more of your open complaints are reported within {radius} m of each other, they will appear here as a group.</EmptyState></Card>
          ) : groups.map((g) => (
            <Card key={g.key} title={`${g.count} complaints near ${g.address.split(',')[0]}`} actions={<span className="text-xs text-gray-600">Spread over {fmtDistance(g.spread)}</span>} pad={false}>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr><th className="th">Complaint</th><th className="th">Status</th><th className="th">Due</th><th className="th">From group centre</th></tr></thead>
                  <tbody>{g.rows.map((r) => (
                    <tr key={r.id}>
                      <td className="td"><Link to={`/department/complaints/${r.id}`} className="whitespace-nowrap font-bold text-navy underline">{r.id}</Link><span className="block text-xs text-gray-600">{r.title}</span></td>
                      <td className="td"><StatusBadge status={r.status} /></td>
                      <td className="td whitespace-nowrap">{r.expectedCompletion ? fmtDate(r.expectedCompletion) : r.status === 'Under Review' && r.acceptanceDeadline ? `Accept by ${fmtDate(r.acceptanceDeadline)}` : '—'}{isOverdue(r) && <span className="ml-1 text-xs font-bold text-red-700">Overdue</span>}{isUnaccepted(r) && <span className="ml-1 text-xs font-bold text-amber-700">Awaiting acceptance</span>}</td>
                      <td className="td whitespace-nowrap">{fmtDistance(r.distance)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      )}</Async>
    </>
  );
}