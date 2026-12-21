import { Link } from 'react-router-dom';
import { ChevronRight, Loader2, AlertCircle, CheckCircle2, Info, Inbox } from 'lucide-react';
import { STATUS_COLORS } from '../utils/helpers';

export function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || '#6b7280';
  return (
    <span className="inline-block whitespace-nowrap rounded border px-2 py-0.5 text-xs font-bold" style={{ color, borderColor: color, background: `${color}14` }}>
      {status}
    </span>
  );
}

export function Breadcrumbs({ crumbs = [] }) {
  if (!crumbs.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-2">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-gray-600">
        {crumbs.map((c, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight size={12} aria-hidden="true" />}
            {c.to ? <Link to={c.to} className="underline hover:text-navy">{c.label}</Link> : <span aria-current="page">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ title, subtitle, crumbs, actions }) {
  return (
    <header className="mb-5">
      <Breadcrumbs crumbs={crumbs} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-gray-600">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function Card({ title, actions, children, className = '', pad = true }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
          {title && <h2 className="text-base font-bold">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={pad ? 'p-4' : ''}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, icon: Icon, hint, tone = 'navy' }) {
  const tones = { navy: 'text-navy', red: 'text-red-700', green: 'text-green-700', amber: 'text-amber-700', purple: 'text-purple-700' };
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">{label}</p>
        {Icon && <Icon size={18} className={tones[tone]} aria-hidden="true" />}
      </div>
      <p className={`mt-1 font-heading text-3xl font-bold ${tones[tone]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export function Field({ label, htmlFor, error, hint, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-xs font-bold text-red-700">{error}</p>}
    </div>
  );
}

export function Alert({ tone = 'info', children }) {
  const t = {
    info: ['border-blue-200 bg-blue-50 text-blue-900', Info],
    warn: ['border-amber-300 bg-amber-50 text-amber-900', AlertCircle],
    error: ['border-red-300 bg-red-50 text-red-900', AlertCircle],
    success: ['border-green-300 bg-green-50 text-green-900', CheckCircle2],
  }[tone];
  const Icon = t[1];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-2 rounded border p-3 text-sm ${t[0]}`}>
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 p-10 text-sm text-gray-600" role="status">
      <Loader2 size={18} className="animate-spin" aria-hidden="true" /> {label}
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="flex flex-col items-center gap-2 p-8 text-center">
      <Inbox size={28} className="text-gray-400" aria-hidden="true" />
      <p className="font-bold text-gray-700">{title}</p>
      {children && <p className="max-w-md text-sm text-gray-600">{children}</p>}
      {action}
    </div>
  );
}

/** Shows the loading state, an error, or the page content. */
export function Async({ q, children }) {
  if (q.loading && !q.data) return <Loading />;
  if (q.error) return <Alert tone="error">{q.error}</Alert>;
  return children(q.data);
}

export const ScoreBar = ({ value }) => (
  <div className="h-2 w-full rounded bg-gray-200" role="img" aria-label={`${value} out of 100`}>
    <div className="h-2 rounded bg-navy" style={{ width: `${Math.min(100, value)}%` }} />
  </div>
);

export const PhotoGrid = ({ photos = [], label }) => (
  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
    {photos.map((p, i) => (
      <li key={i} className="overflow-hidden rounded border border-gray-200 bg-gray-100">
        {p.url ? (
          <img src={p.url} alt={`${label} ${i + 1}`} className="h-32 w-full object-cover" />
        ) : (
          <div className="flex h-32 flex-col items-center justify-center gap-1 text-xs text-gray-500">Demo photo<span>{p.caption}</span></div>
        )}
      </li>
    ))}
  </ul>
);
