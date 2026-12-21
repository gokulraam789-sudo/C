import { Link } from 'react-router-dom';
import { FilePlus, ListChecks, Clock, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader, StatCard, Alert } from '../../components/ui';
import ComplaintsTable from '../../components/ComplaintsTable';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const q = useApi(() => api.listComplaints({ citizenId: user.id }), [user.id]);
  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} subtitle="Report problems in your neighbourhood and follow each one until it is fixed."
        actions={<Link to="/citizen/report" className="btn btn-primary"><FilePlus size={16} aria-hidden="true" /> Report an issue</Link>} />
      <Async q={q}>{(list) => {
        const awaiting = list.filter((c) => c.status === 'Resolution Submitted');
        const active = list.filter((c) => !['Resolved'].includes(c.status));
        return (
          <div className="space-y-5">
            {awaiting.length > 0 && (
              <Alert tone="warn">
                <strong>{awaiting.length} fix{awaiting.length > 1 ? 'es are' : ' is'} waiting for your review.</strong>{' '}
                {awaiting.map((c) => <Link key={c.id} to={`/citizen/complaints/${c.id}`} className="mr-2 font-bold underline">Review {c.id}</Link>)}
              </Alert>
            )}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 " >
              <StatCard label="My complaints" value={list.length} icon={ListChecks} />
              <StatCard label="Still open" value={active.length} icon={Clock} tone="amber" />
              <StatCard label="Awaiting my review" value={awaiting.length} icon={ShieldCheck} tone="purple" />
              <StatCard label="Resolved" value={list.filter((c) => c.status === 'Resolved').length} icon={CheckCircle2} tone="green" />
            </div>
            <Card title="Recent complaints" actions={<Link to="/citizen/complaints" className="text-sm font-bold text-navy underline">View all</Link>}>
              <ComplaintsTable complaints={list.slice(0, 5)} base="/citizen/complaints" />
            </Card>
            <Card title="See what is happening near you">
              <p className="mb-3 text-sm text-gray-700">Before reporting, check whether a neighbour already has. Add your support with “I am affected too”.</p>
              <Link to="/citizen/map" className="btn btn-secondary">Open nearby issues</Link>
            </Card>
          </div>
        );
      }}</Async>
    </>
  );
}
