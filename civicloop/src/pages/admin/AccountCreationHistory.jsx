import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Async, Card, PageHeader } from '../../components/ui';
import { fmtDateTime } from '../../utils/helpers';

const KIND = { department: 'Department', department_account: 'Department account', admin_account: 'Admin account' };

export default function AccountCreationHistory() {
  const q = useApi(() => api.getAccountHistory());
  const [kind, setKind] = useState('');
  const [text, setText] = useState('');
  return (
    <>
      <PageHeader title="Account creation history" subtitle="Who created each department, department account and administrator account. Visible to administrators only." crumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Account history' }]} />
      <Card pad={false}>
        <div className="flex flex-wrap gap-3 border-b border-gray-200 p-4">
          <div className="min-w-[200px] flex-1"><label htmlFor="q" className="label">Search</label><input id="q" className="input" placeholder="Name, email or creator" value={text} onChange={(e) => setText(e.target.value)} /></div>
          <div><label htmlFor="k" className="label">Type</label><select id="k" className="input" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All types</option>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        </div>
        <Async q={q}>{(list) => {
          const rows = list.filter((r) => (!kind || r.kind === kind) && `${r.targetName} ${r.targetEmail} ${r.createdByName} ${r.createdByEmail}`.toLowerCase().includes(text.toLowerCase()));
          if (rows.length === 0) return <p className="p-4 text-sm text-gray-600">No matching records.</p>;
          return (
            <div className="overflow-x-auto"><table className="w-full">
              <thead><tr><th className="th">Created on</th><th className="th">Type</th><th className="th">Name</th><th className="th">Email</th><th className="th">Details</th><th className="th">Created by</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.id}>
                  <td className="td whitespace-nowrap">{fmtDateTime(r.at)}</td>
                  <td className="td font-bold">{KIND[r.kind]}</td>
                  <td className="td">{r.targetName}</td>
                  <td className="td">{r.targetEmail || '—'}</td>
                  <td className="td">{r.detail || '—'}</td>
                  <td className="td"><span className="font-bold">{r.createdByName}</span>{r.createdByEmail && <span className="block text-xs text-gray-600">{r.createdByEmail}</span>}</td>
                </tr>
              ))}</tbody>
            </table></div>
          );
        }}</Async>
      </Card>
    </>
  );
}