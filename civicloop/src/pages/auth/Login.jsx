import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../components/Layouts';
import { Alert, Field } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { homePath } from '../../utils/helpers';

const DEMO = [
  ['Citizen (Tharika)', 'tharika@civicloop.demo'], ['Citizen (Arjun)', 'arjun@civicloop.demo'],
  ['Roads department', 'roads@civicloop.demo'], ['Waste department', 'waste@civicloop.demo'],
  ['Water department', 'water@civicloop.demo'], ['Lights department', 'lights@civicloop.demo'], ['Administrator', 'admin@civicloop.demo'],
];

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [error, setError] = useState('');
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm();
  if (user) return <Navigate to={homePath(user.role)} replace />;

  const onSubmit = async ({ email, password }) => {
    setError('');
    try {
      const u = await login(email, password);
      nav(loc.state?.from && loc.state.from.startsWith(homePath(u.role)) ? loc.state.from : homePath(u.role), { replace: true });
    } catch (e) { setError(e.message); }
  };

  return (
    <AuthLayout title="Log in" subtitle="Log in to report issues, track complaints or manage your department.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="username" className="input" {...register('email', { required: 'Enter your email address', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' } })} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="current-password" className="input" {...register('password', { required: 'Enter your password' })} />
        </Field>
        <button className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Logging in…' : 'Log in'}</button>
        <p className="text-center text-sm">New citizen? <Link className="font-bold text-navy underline" to="/register">Create an account</Link></p>
      </form>
      <div className="mt-5 border-t border-gray-200 pt-4">
        <h2 className="text-sm font-bold">Demonstration accounts</h2>
        <p className="mb-2 text-xs text-gray-600">For demonstration only. Every demo account uses the password <code>demo1234</code>. Select one to fill the form.</p>
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {DEMO.map(([label, email]) => (
            <li key={email}><button type="button" className="min-h-[44px] w-full rounded border border-gray-300 px-2 text-left text-xs hover:bg-gray-50" onClick={() => { setValue('email', email); setValue('password', 'demo1234'); }}><span className="font-bold">{label}</span><br />{email}</button></li>
          ))}
        </ul>
      </div>
    </AuthLayout>
  );
}
