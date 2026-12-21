import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Alert, Card, Field, PageHeader } from '../../components/ui';
import { fmtDate } from '../../utils/helpers';

export default function Profile() {
  const { user } = useAuth();
  const [msg, setMsg] = useState(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { name: user.name, mobile: user.mobile } });
  const onSubmit = async (d) => {
    setMsg(null);
    try { await api.updateProfile(user.id, d); setMsg({ tone: 'success', text: 'Profile updated.' }); } catch (e) { setMsg({ tone: 'error', text: e.message }); }
  };
  return (
    <>
      <PageHeader title="Profile" crumbs={[{ label: 'Dashboard', to: '/citizen' }, { label: 'Profile' }]} />
      <div className="mx-auto max-w-xl space-y-4">
        <Card title="Your details">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
            <Field label="Full name" htmlFor="name" error={errors.name?.message}><input id="name" className="input" {...register('name', { required: 'Enter your name' })} /></Field>
            <Field label="Mobile number" htmlFor="mobile" hint="10 digits" error={errors.mobile?.message}><input id="mobile" inputMode="numeric" maxLength={10} className="input" {...register('mobile', { required: 'Enter your mobile number', pattern: { value: /^\d{10}$/, message: 'Must be exactly 10 digits' } })} /></Field>
            <Field label="Email" htmlFor="email" hint="Email cannot be changed here."><input id="email" className="input bg-gray-50" value={user.email} readOnly /></Field>
            <button className="btn btn-primary" disabled={isSubmitting}>Save changes</button>
          </form>
        </Card>
        <Card title="Account"><p className="text-sm">Role: <strong>Citizen</strong></p><p className="text-sm">Member since {fmtDate(user.createdAt)}</p></Card>
      </div>
    </>
  );
}
