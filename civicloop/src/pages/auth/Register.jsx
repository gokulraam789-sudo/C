import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../components/Layouts';
import { Alert, Field } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { homePath } from '../../utils/helpers';

export default function Register() {
  const { user, register: signUp } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();
  if (user) return <Navigate to={homePath(user.role)} replace />;

  const onSubmit = async (d) => {
    setError('');
    try { await signUp({ name: d.name, mobile: d.mobile, email: d.email, password: d.password }); nav('/citizen', { replace: true }); }
    catch (e) { setError(e.message); }
  };
  return (
    <AuthLayout title="Create a citizen account" subtitle="Report civic issues in Chennai and follow them until they are fixed.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {error && <Alert tone="error">{error}</Alert>}
        <Field label="Full name" htmlFor="name" error={errors.name?.message}>
          <input id="name" autoComplete="name" className="input" {...register('name', { required: 'Enter your full name', minLength: { value: 2, message: 'Name is too short' } })} />
        </Field>
        <Field label="Mobile number" htmlFor="mobile" hint="10 digits, without +91" error={errors.mobile?.message}>
          <input id="mobile" inputMode="numeric" autoComplete="tel-national" maxLength={10} className="input" {...register('mobile', { required: 'Enter your mobile number', pattern: { value: /^\d{10}$/, message: 'Mobile number must be exactly 10 digits' } })} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" className="input" {...register('email', { required: 'Enter your email address', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' } })} />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 8 characters" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="new-password" className="input" {...register('password', { required: 'Create a password', minLength: { value: 8, message: 'Password must be at least 8 characters' } })} />
        </Field>
        <Field label="Confirm password" htmlFor="confirm" error={errors.confirm?.message}>
          <input id="confirm" type="password" autoComplete="new-password" className="input" {...register('confirm', { validate: (v) => v === watch('password') || 'Passwords do not match' })} />
        </Field>
        <button className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Creating account…' : 'Create account'}</button>
        <p className="text-center text-sm">Already registered? <Link className="font-bold text-navy underline" to="/login">Log in</Link></p>
      </form>
    </AuthLayout>
  );
}
