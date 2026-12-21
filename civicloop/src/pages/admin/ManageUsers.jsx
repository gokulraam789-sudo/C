import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Alert, Async, Card, Field, PageHeader } from '../../components/ui';

const ROLE = { citizen: 'Citizen', department: 'Department', admin: 'Administrator' };
const EMPTY = { name: '', email: '', departmentId: '', password: '' };

export default function ManageUsers() {
  const { user: me } = useAuth();
  const users = useApi(() => api.getUsers());
  const depts = useApi(() => api.getDepartments());
  const [role, setRole] = useState('');
  const [text, setText] = useState('');
  const [show, setShow] = useState(null); // null | 'department' | 'admin'
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState(null);
  const deptName = (id) => (depts.data || []).find((d) => d.id === id)?.name || '—';
  const open = (kind) => { setShow(show === kind ? null : kind); setForm(EMPTY); setMsg(null); };

  async function create(e) {
    e.preventDefault(); setMsg(null);
    try {
      if (show === 'admin') await api.createAdminUser(me, form);
      else await api.createDepartmentUser(form);
      setMsg({ tone: 'success', text: show === 'admin' ? 'Administrator account created. They can now sign in and create other administrators.' : 'Department account created.' });
      setForm(EMPTY); setShow(null);
    } catch (err) { setMsg({ tone: 'error', text: err.message }); }
  }
  return (
    <>
      <PageHeader title="Manage users" crumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Users' }]} actions={<div className="flex flex-wrap gap-2"><button className="btn btn-primary" onClick={() => open('department')}>Add department account</button><button className="btn btn-primary" onClick={() => open('admin')}>Add administrator</button></div>} />
      {msg && <div className="mb-3"><Alert tone={msg.tone}>{msg.text}</Alert></div>}
      {show && (
        <Card title={show === 'admin' ? 'New administrator account' : 'New department account'} className="mb-4">
          {show === 'admin' && <p className="mb-3 text-sm text-gray-700">Administrators can manage everything on the platform, including creating other administrator accounts. Only give this to people you trust.</p>}
          <form onSubmit={create} className="grid gap-3 sm:grid-cols-2">
            <Field label={show === 'admin' ? 'Full name' : 'Officer name'} htmlFor="un"><input id="un" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
            <Field label="Email" htmlFor="ue"><input id="ue" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
            {show === 'department' && (
              <Field label="Department" htmlFor="ud"><select id="ud" className="input" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} required><option value="">Choose</option>{(depts.data || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
            )}
            <Field label="Temporary password" htmlFor="up" hint="At least 8 characters"><input id="up" type="text" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Field>
            <div className="sm:col-span-2"><button className="btn btn-primary">Create account</button></div>
          </form>
        </Card>
      )}
      <Card pad={false}>
        <div className="flex flex-wrap gap-3 border-b border-gray-200 p-4">
          <div className="min-w-[200px] flex-1"><label htmlFor="q" className="label">Search</label><input id="q" className="input" placeholder="Name or email" value={text} onChange={(e) => setText(e.target.value)} /></div>
          <div><label htmlFor="r" className="label">Role</label><select id="r" className="input" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option>{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        </div>
        <Async q={users}>{(list) => {
          const rows = list.filter((u) => (!role || u.role === role) && `${u.name} ${u.email}`.toLowerCase().includes(text.toLowerCase()));
          return (
            <div className="overflow-x-auto"><table className="w-full"><thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Role</th><th className="th">Department</th><th className="th">Status</th><th className="th">Action</th></tr></thead>
              <tbody>{rows.map((u) => (
                <tr key={u.id}><td className="td font-bold">{u.name}</td><td className="td">{u.email}</td><td className="td">{ROLE[u.role]}</td><td className="td">{u.role === 'department' ? deptName(u.departmentId) : '—'}</td>
                  <td className="td"><span className={`font-bold ${u.active ? 'text-green-700' : 'text-red-700'}`}>{u.active ? 'Active' : 'Deactivated'}</span></td>
                  <td className="td">{u.id === me.id ? <span className="text-xs text-gray-500">This is you</span> : <button className={u.active ? 'btn btn-danger' : 'btn btn-secondary'} onClick={() => api.setUserActive(u.id, !u.active)}>{u.active ? 'Deactivate' : 'Activate'}</button>}</td></tr>
              ))}</tbody></table></div>
          );
        }}</Async>
      </Card>
    </>
  );
}