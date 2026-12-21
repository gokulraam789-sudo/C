import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Alert, Async, Card, Field, PageHeader } from '../../components/ui';

export default function ManageDepartments() {
  const depts = useApi(() => api.getDepartments());
  const [edit, setEdit] = useState(null); // null | {} (new) | dept
  const [msg, setMsg] = useState(null);
  const say = (tone, text) => setMsg({ tone, text });

  async function saveDept(e) {
    e.preventDefault();
    try { await api.saveDepartment(edit); setEdit(null); say('success', 'Department saved.'); } catch (err) { say('error', err.message); }
  }
  return (
    <>
      <PageHeader title="Manage departments" crumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Departments' }]} actions={<button className="btn btn-primary" onClick={() => setEdit({ name: '', code: '', email: '', acceptDays: 3 })}>Add department</button>} />
      {msg && <div className="mb-3"><Alert tone={msg.tone}>{msg.text}</Alert></div>}
      {edit && (
        <Card title={edit.id ? 'Edit department' : 'New department'} className="mb-4">
          <form onSubmit={saveDept} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Name" htmlFor="dn"><input id="dn" className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} required /></Field>
            <Field label="Code" htmlFor="dc"><input id="dc" className="input" value={edit.code || ''} onChange={(e) => setEdit({ ...edit, code: e.target.value })} /></Field>
            <Field label="Contact email" htmlFor="de"><input id="de" type="email" className="input" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} required /></Field>
            <Field label="Acceptance period" htmlFor="da" hint="Time the department has to accept a new assignment before it is escalated to you.">
              <select id="da" className="input" value={edit.acceptDays || 3} onChange={(e) => setEdit({ ...edit, acceptDays: Number(e.target.value) })}>
                <option value={3}>3 days</option><option value={5}>5 days</option><option value={7}>7 days</option>
              </select>
            </Field>
            <div className="flex gap-2 sm:col-span-2 lg:col-span-4"><button className="btn btn-primary">Save department</button><button type="button" className="btn btn-secondary" onClick={() => setEdit(null)}>Cancel</button></div>
          </form>
        </Card>
      )}
      <Card title="Departments" pad={false}>
        <Async q={depts}>{(list) => (
          <div className="overflow-x-auto"><table className="w-full"><thead><tr><th className="th">Name</th><th className="th">Code</th><th className="th">Email</th><th className="th">Acceptance period</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
            <tbody>{list.map((d) => (
              <tr key={d.id}><td className="td font-bold">{d.name}</td><td className="td">{d.code}</td><td className="td">{d.email}</td><td className="td">{d.acceptDays || 3} days</td>
                <td className="td"><span className={`font-bold ${d.active ? 'text-green-700' : 'text-gray-500'}`}>{d.active ? 'Active' : 'Inactive'}</span></td>
                <td className="td"><div className="flex gap-2"><button className="btn btn-secondary" onClick={() => setEdit(d)}>Edit</button><button className={d.active ? 'btn btn-danger' : 'btn btn-secondary'} onClick={() => api.setDepartmentActive(d.id, !d.active)}>{d.active ? 'Deactivate' : 'Activate'}</button></div></td></tr>
            ))}</tbody></table></div>
        )}</Async>
      </Card>
    </>
  );
}