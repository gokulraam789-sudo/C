import { MapPin, Users, CalendarClock, Building2, Tag, Crosshair } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, StatusBadge, PhotoGrid, Alert } from './ui';
import Timeline from './Timeline';
import { MiniMap } from './maps';
import { fmtDate, fmtDateTime, isOverdue, isUnaccepted } from '../utils/helpers';

const Meta = ({ icon: Icon, label, children }) => (
  <div className="flex gap-2">
    <Icon size={16} className="mt-0.5 shrink-0 text-gray-500" aria-hidden="true" />
    <div><dt className="text-xs text-gray-500">{label}</dt><dd className="text-sm">{children}</dd></div>
  </div>
);

/** Shared complaint detail body. Role-specific action panels are passed as `actions`; `groupBase` links duplicates. */
export default function ComplaintView({ c, actions, showCitizen = false, groupBase }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-navy">{c.id}</p>
            <div className="flex items-center gap-2">
              {c.isFake && <span className="rounded border border-red-700 bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">Fake</span>}
              {isOverdue(c) && <span className="text-xs font-bold text-red-700">Overdue</span>}
              {isUnaccepted(c) && <span className="text-xs font-bold text-amber-700">Awaiting acceptance</span>}              
              <StatusBadge status={c.status} />
            </div>
          </div>
          <h2 className="mt-2 text-xl font-bold">{c.title}</h2>
          <p className="mt-2 whitespace-pre-line text-sm text-gray-800">{c.description}</p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <Meta icon={Building2} label="Department">{c.departmentName || 'Not assigned yet'}</Meta>
            <Meta icon={CalendarClock} label="Reported">{fmtDateTime(c.createdAt)}</Meta>
            {c.acceptanceDeadline && <Meta icon={CalendarClock} label="Acceptance deadline">{fmtDate(c.acceptanceDeadline)}{c.acceptedAt ? ' (accepted)' : ''}</Meta>}
            <Meta icon={CalendarClock} label="Resolution deadline (promised by department)">{c.expectedCompletion ? `${fmtDate(c.expectedCompletion)} (${c.resolutionDays} day${c.resolutionDays === 1 ? '' : 's'})` : 'Set when the department accepts'}</Meta>
            <Meta icon={Users} label="Citizens affected">{c.supportCount} supporting + the reporter</Meta>
            <Meta icon={MapPin} label="Location">{c.address}</Meta>
            {c.accuracy != null && <Meta icon={Crosshair} label="GPS accuracy">±{c.accuracy} m</Meta>}
            {showCitizen && <Meta icon={Users} label="Reported by">{c.citizenName}</Meta>}
          </dl>
        </Card>

        {c.group && (
          <Alert tone="info">
            Part of duplicate group <strong>{c.group.id}</strong> (linked, not merged). Other complaints in the group:{' '}
            {c.groupMembers.map((m, i) => (
              <span key={m.id}>{i > 0 && ', '}{groupBase ? <Link className="underline" to={`${groupBase}/${m.id}`}>{m.id}</Link> : m.id}</span>
            ))}
          </Alert>
        )}

        <Card title="Photos of the issue"><PhotoGrid photos={c.images} label="Issue photo" /></Card>
        {c.resolutionImages.length > 0 && <Card title="Resolution evidence from the department"><PhotoGrid photos={c.resolutionImages} label="Resolution photo" /></Card>}
        <Card title="Location"><MiniMap lat={c.lat} lng={c.lng} /></Card>
        {c.verifications.length > 0 && (
          <Card title="Citizen verification decisions">
            <ul className="space-y-2 text-sm">
              {c.verifications.map((v, i) => (
                <li key={i}><strong className={v.decision === 'confirmed' ? 'text-green-700' : 'text-red-700'}>{v.decision === 'confirmed' ? 'Confirmed resolved' : 'Rejected'}</strong> by {v.by} on {fmtDate(v.at)}{v.comment && <> — {v.comment}</>}</li>
              ))}
            </ul>
          </Card>
        )}
      </div>
      <div className="space-y-4">
        {actions}
        <Card title="Status history & activity"><Timeline complaint={c} /></Card>
      </div>
    </div>
  );
}
