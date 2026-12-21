export const STATUSES = ['Submitted', 'Under Review', 'In Progress', 'Resolution Submitted', 'Resolved', 'Reopened'];

// What each status means (also shown in the map legend)
export const STATUS_INFO = {
  Submitted: 'The citizen has submitted the complaint.',
  'Under Review': 'The complaint has been received by the department and is under review.',
  'In Progress': 'The department has accepted the issue and started working on it, with an expected completion date.',
  'Resolution Submitted': 'The work is complete and the department is waiting for the citizen to verify it.',
  Resolved: 'The citizen has verified the work done by the department and the complaint is closed.',
  Reopened: 'The citizen found that the issue was not resolved and reopened the complaint.',
};

// Resolved complaints are not shown on the maps
export const MAP_STATUS_LABELS = STATUSES.filter((s) => s !== 'Resolved');
export const MAP_STATUS_INFO = STATUS_INFO;
export const mapStatus = (status) => status;

export const STATUS_COLORS = {
  Submitted: '#6b7280',
  'Under Review': '#b45309',
  'In Progress': '#4f46e5',
  'Resolution Submitted': '#7c3aed',
  Resolved: '#15803d',
  Reopened: '#dc2626',
};

export const DAY = 86400000;
export const HOUR = 3600000;

export const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const fmtDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

export const toDateInput = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');

/** Distance in metres between two GPS points (demo stand-in for PostGIS ST_DWithin). */
export function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export const fmtDistance = (m) => (m == null ? '' : m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

export const hoursSince = (iso) => (iso ? (Date.now() - new Date(iso).getTime()) / HOUR : 0);

/** Overdue = the department started the work, promised a date, and that date has passed. */
export const isOverdue = (c) =>
  ['In Progress', 'Reopened'].includes(c.status) && !!c.acceptedAt && !!c.expectedCompletion
  && new Date(c.expectedCompletion).getTime() < Date.now();

/** Awaiting acceptance = with a department (Under Review), not accepted, and the acceptance deadline has passed. */
export const isUnaccepted = (c) =>
  c.status === 'Under Review' && !c.acceptedAt && !!c.acceptanceDeadline && new Date(c.acceptanceDeadline).getTime() < Date.now();

/** A department rejected it: the complaint is back to Submitted, waiting for the admin to assign it again. */
export const wasRejected = (c) => c.updates?.some((u) => u.type === 'rejection') && c.status === 'Submitted';

export const homePath = (role) => ({ citizen: '/citizen', department: '/department', admin: '/admin' }[role] || '/public');