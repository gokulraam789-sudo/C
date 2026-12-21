import { fmtDateTime } from '../utils/helpers';
import { StatusBadge } from './ui';

const LABELS = {
  assignment: 'Assignment', acceptance: 'Accepted', rejection: 'Rejected', progress: 'Progress note',
  expected_date: 'Expected date', resolution: 'Resolution evidence', duplicate: 'Duplicate group',
};

/** Merges status history and activity events (assignment, notes...) into one timeline, newest first. */
export default function Timeline({ complaint }) {
  const items = [
    ...complaint.history.map((h) => ({ at: h.at, kind: 'status', status: h.status, actor: h.actor, note: h.note })),
    ...complaint.updates.map((u) => ({ at: u.at, kind: 'activity', label: LABELS[u.type] || u.type, actor: u.actor, note: u.note })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <ol className="space-y-4 border-l-2 border-gray-200 pl-4">
      {items.map((it, i) => (
        <li key={i} className="relative">
          <span className={`absolute -left-[22px] top-1.5 h-3 w-3 rounded-full border-2 border-white ${it.kind === 'status' ? 'bg-navy' : 'bg-gray-400'}`} aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-2">
            {it.kind === 'status' ? <StatusBadge status={it.status} /> : <span className="text-xs font-bold text-gray-700">{it.label}</span>}
            <span className="text-xs text-gray-500">{fmtDateTime(it.at)}</span>
          </div>
          {it.note && <p className="mt-1 text-sm">{it.note}</p>}
          <p className="text-xs text-gray-500">by {it.actor}</p>
        </li>
      ))}
    </ol>
  );
}
