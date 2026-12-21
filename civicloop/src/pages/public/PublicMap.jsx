import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader } from '../../components/ui';
import { IssueMap } from '../../components/maps';

export default function PublicMap() {
  const q = useApi(() => api.getPublicComplaints());
  const depts = useApi(() => api.getDepartments());
  return (
    <>
      <PageHeader title="Public civic map" subtitle="Every reported issue in Chennai, coloured by status. Reporter details and photos are never shown." crumbs={[{ label: 'Public dashboard', to: '/public' }, { label: 'Civic map' }]} />
      <Card><Async q={q}>{(list) => <IssueMap complaints={list} departments={depts.data || []} height={540} />}</Async></Card>
    </>
  );
}
