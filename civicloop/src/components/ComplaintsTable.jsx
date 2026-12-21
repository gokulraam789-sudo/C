import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { StatusBadge, EmptyState } from './ui';
import { fmtDate, isOverdue, isUnaccepted } from '../utils/helpers';

/** Table on desktop, stacked cards on mobile. `base` is the details route prefix. */
export default function ComplaintsTable({ complaints, base, showDept = false, showCitizen = false }) {
  if (!complaints.length) return <EmptyState title="No complaints found">Try changing the filters or search.</EmptyState>;
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">ID</th><th className="th">Issue</th><th className="th">Status</th>
              {showDept && <th className="th">Department</th>}
              {showCitizen && <th className="th">Reported by</th>}
              <th className="th">Reported</th><th className="th">Deadline</th><th className="th">Support</th>
            </tr>
          </thead>
          <tbody>
            {complaints.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="td whitespace-nowrap"><Link className="font-bold text-navy underline" to={`${base}/${c.id}`}>{c.id}</Link></td>
                <td className="td"><p className="font-bold">{c.title}</p><p className="text-xs text-gray-500">{c.address.split(',')[0]}</p></td>
                <td className="td"><StatusBadge status={c.status} /></td>
                {showDept && <td className="td">{c.departmentName || <span className="text-gray-400">Unassigned</span>}</td>}
                {showCitizen && <td className="td">{c.citizenName}</td>}
                <td className="td whitespace-nowrap">{fmtDate(c.createdAt)}</td>
                <td className="td whitespace-nowrap">{c.expectedCompletion ? fmtDate(c.expectedCompletion) : c.status === 'Under Review' && c.acceptanceDeadline ? `Accept by ${fmtDate(c.acceptanceDeadline)}` : '—'}{isOverdue(c) && <span className="ml-1 text-xs font-bold text-red-700">Overdue</span>}{isUnaccepted(c) && <span className="ml-1 text-xs font-bold text-amber-700">Awaiting acceptance</span>}</td>
                <td className="td">{c.supportCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-gray-100 md:hidden">
        {complaints.map((c) => (
          <li key={c.id} className="py-3">
            <Link to={`${base}/${c.id}`} className="block min-h-[44px]">
              <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-navy">{c.id}</span><StatusBadge status={c.status} /></div>
              <p className="mt-1 font-bold">{c.title}</p>
              <p className="text-xs text-gray-500">{fmtDate(c.createdAt)}{showDept && c.departmentName ? ` · ${c.departmentName}` : ''}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-gray-600"><Users size={12} aria-hidden="true" /> {c.supportCount} affected too{isOverdue(c) && <span className="ml-2 font-bold text-red-700">Overdue</span>}{isUnaccepted(c) && <span className="ml-2 font-bold text-amber-700">Awaiting acceptance</span>}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
