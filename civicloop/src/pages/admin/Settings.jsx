import { useEffect, useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import { Alert, Async, Card, Field, PageHeader } from '../../components/ui';

export default function Settings() {
  const q = useApi(() => api.getSettings());
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { if (q.data && !form) setForm(q.data); }, [q.data, form]);
  async function save(e) {
    e.preventDefault(); setMsg(null);
    try { await api.saveSettings(form); setMsg({ tone: 'success', text: 'Settings saved.' }); } catch (err) { setMsg({ tone: 'error', text: err.message }); }
  }
  return (
    <>
      <PageHeader title="Settings" crumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Settings' }]} />
      <div className="mx-auto max-w-xl space-y-4">
        <Async q={q}>{() => form && (
          <Card title="Duplicate detection">
            <form onSubmit={save} className="space-y-4" noValidate>
              {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
              <Field label="Duplicate detection radius (metres)" htmlFor="r" hint="Default 100. Allowed range 10 to 1000.">
                <input id="r" type="number" min={10} max={1000} className="input" value={form.duplicateRadius} onChange={(e) => setForm({ ...form, duplicateRadius: e.target.value })} />
              </Field>
              <button className="btn btn-primary">Save settings</button>
            </form>
          </Card>
        )}</Async>
        <Card title="Demo data">
          <p className="mb-3 text-sm text-gray-700">Phase 1 stores everything in your browser. Reset to restore the original demo complaints and accounts.</p>
          <button className="btn btn-danger" onClick={() => { if (window.confirm('Reset all demo data? Your changes will be lost.')) { api.resetDemo(); setForm(null); } }}>Reset demo data</button>
        </Card>
      </div>
    </>
  );
}
