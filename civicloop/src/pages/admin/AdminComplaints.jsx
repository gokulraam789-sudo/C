import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader } from '../../components/ui';
import ComplaintsTable from '../../components/ComplaintsTable';

export default function AdminComplaints() {
  const q = useApi(() => api.listComplaints({ q: '', status: '', departmentId: '', overdue: false, unaccepted: false }), []);
  return (
    <>
      <PageHeader title="Complaints" crumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Complaints' }]} />
      <Card pad={false}>
        <div className="p-4">
          <Async q={q}>{(list) => <ComplaintsTable complaints={list} base="/admin/complaints" showDept showCitizen />}</Async>
        </div>
      </Card>
    </>
  );
}