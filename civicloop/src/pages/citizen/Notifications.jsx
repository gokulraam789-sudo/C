import { Link } from 'react-router-dom';
import { Bell, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, EmptyState, PageHeader } from '../../components/ui';
import { fmtDateTime, homePath } from '../../utils/helpers';

const COMPLAINTS_BASE = { citizen: '/citizen/complaints', department: '/department/complaints', admin: '/admin/complaints' };
const EMPTY_TEXT = {
  citizen: 'Updates about your complaints will appear here.',
  department: 'New assignments, citizen decisions and administrator decisions will appear here.',
  admin: 'Rejected assignments, reopened complaints, fake-complaint reports and account removals will appear here.',
};

export default function Notifications() {
  const { user } = useAuth();
  const q = useApi(() => api.getNotifications(user.id), [user.id]);
  // Where a notification leads: its own link, or the complaint it is about, or nowhere.
  const target = (n) => n.link || (n.complaintId ? `${COMPLAINTS_BASE[user.role]}/${n.complaintId}` : null);
  const body = (n) => (
    <>
      <Bell size={18} className={`mt-0.5 shrink-0 ${n.read ? 'text-gray-400' : 'text-navy'}`} aria-hidden="true" />
      <div><p className={`text-sm ${n.read ? '' : 'font-bold'}`}>{n.title}</p><p className="text-sm text-gray-600">{n.body}</p><p className="text-xs text-gray-500">{fmtDateTime(n.createdAt)}</p></div>
    </>
  );
  return (
    <>
      <PageHeader title="Notifications" crumbs={[{ label: 'Dashboard', to: homePath(user.role) }, { label: 'Notifications' }]}
        actions={<><button className="btn btn-secondary" onClick={q.refresh}><RefreshCw size={16} aria-hidden="true" /> Refresh</button><button className="btn btn-secondary" onClick={() => api.markNotificationsRead(user.id)}>Mark all as read</button></>} />
      <Card pad={false}>
        <Async q={q}>{(list) => list.length === 0 ? <EmptyState title="No notifications yet">{EMPTY_TEXT[user.role]}</EmptyState> : (
          <ul className="divide-y divide-gray-100">
            {list.map((n) => (
              <li key={n.id} className={n.read ? '' : 'bg-blue-50'}>
                {target(n)
                  ? <Link to={target(n)} onClick={() => api.markNotificationsRead(user.id, n.id)} className="flex min-h-[44px] items-start gap-3 p-4">{body(n)}</Link>
                  : <button type="button" onClick={() => api.markNotificationsRead(user.id, n.id)} className="flex min-h-[44px] w-full items-start gap-3 p-4 text-left">{body(n)}</button>}
              </li>
            ))}
          </ul>
        )}</Async>
      </Card>
    </>
  );
}