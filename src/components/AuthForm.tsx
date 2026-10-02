"use client";

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FcGoogle } from 'react-icons/fc';
import { FaFacebook } from 'react-icons/fa';
import { FiAlertCircle, FiCheckCircle, FiEye, FiEyeOff, FiLock, FiMail, FiUser } from 'react-icons/fi';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { AuthShell } from './AuthShell';

interface AuthFormProps {
  mode: 'login' | 'register';
}

function Field({ icon, trailing, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { icon: React.ReactNode; trailing?: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">{icon}</span>
      <input {...props} className="field pl-11 pr-11" />
      {trailing && <span className="absolute right-3 top-1/2 -translate-y-1/2">{trailing}</span>}
    </div>
  );
}

const AuthForm: React.FC<AuthFormProps> = ({ mode }) => {
  const { signUp, signIn, signInWithProvider, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const router = useRouter();

  const isLogin = mode === 'login';

  // once a session exists (login, OAuth return, or signup without email confirmation) go play
  useEffect(() => {
    if (user) router.replace('/');
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isLogin && password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }
    setSubmitting(true);
    if (isLogin) {
      const result = await signIn(email, password);
      if (result && result.error) {
        setError(result.error.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos.' : result.error.message);
      } else {
        router.push('/');
      }
    } else {
      const result = await signUp(email, password, name);
      if (result && result.error) {
        if (result.error.message.includes('already registered')) {
          setError('Este correo ya está registrado.');
        } else if (result.error.message.includes('Invalid email')) {
          setError('El correo no es válido.');
        } else if (result.error.message.includes('Password should be at least')) {
          setError('La contraseña debe tener al menos 6 caracteres.');
        } else {
          setError(result.error.message);
        }
      } else if (result?.needsConfirmation) {
        setConfirmationSent(true);
      }
    }
    setSubmitting(false);
  };

  if (user) {
    return (
      <AuthShell>
        <p className="text-center font-medium text-ok">Ya has iniciado sesión. Redirigiendo…</p>
      </AuthShell>
    );
  }

  if (confirmationSent) {
    return (
      <AuthShell>
        <div className="flex flex-col items-center gap-3 text-center">
          <FiCheckCircle size={44} className="text-ok" />
          <h2 className="font-display text-2xl font-bold">¡Revisa tu correo!</h2>
          <p className="text-sm text-muted">
            Te hemos enviado un enlace de confirmación a <b className="text-fg">{email}</b>. Ábrelo para activar tu cuenta.
          </p>
          <Link href="/login" className="btn btn-primary mt-3 w-full">Ir a iniciar sesión</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div className="mb-6 text-center">
        <h2 className="font-display text-3xl font-bold">
          <span className="text-gradient">{isLogin ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}</span>
        </h2>
        <p className="mt-2 text-sm text-muted">{isLogin ? 'Entra para seguir jugando.' : 'Únete y empieza a ordenar gemas.'}</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {!isLogin && (
          <Field icon={<FiUser size={18} />} type="text" placeholder="Nombre" autoComplete="name" value={name} onChange={e => setName(e.target.value)} required />
        )}
        <Field icon={<FiMail size={18} />} type="email" placeholder="Correo electrónico" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required />
        <Field
          icon={<FiLock size={18} />}
          type={showPassword ? 'text' : 'password'}
          placeholder="Contraseña"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
          trailing={
            <button type="button" onClick={() => setShowPassword(s => !s)} className="grid h-8 w-8 place-items-center rounded-full text-muted hover:text-fg" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
              {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
            </button>
          }
        />
        {!isLogin && (
          <Field icon={<FiLock size={18} />} type={showPassword ? 'text' : 'password'} placeholder="Confirmar contraseña" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
        )}

        <AnimatePresence>
          {error && (
            <motion.div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-bad/10 px-3.5 py-2.5 text-sm text-bad"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <FiAlertCircle className="mt-0.5 flex-none" /> {error}
            </motion.div>
          )}
        </AnimatePresence>

        <button type="submit" disabled={submitting} className="btn btn-primary mt-1 w-full">
          {submitting ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : isLogin ? 'Entrar' : 'Registrarse'}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-line/10" />
        <span className="text-xs text-muted">o continúa con</span>
        <div className="h-px flex-1 bg-line/10" />
      </div>

      <div className="flex flex-col gap-2.5">
        <button onClick={() => signInWithProvider('google')} className="btn btn-ghost w-full py-2.5 text-[0.95rem] font-medium">
          <FcGoogle size={20} /> Continuar con Google
        </button>
        <button onClick={() => signInWithProvider('facebook')} className="btn btn-ghost w-full py-2.5 text-[0.95rem] font-medium">
          <FaFacebook size={20} className="text-[#1877f2]" /> Continuar con Facebook
        </button>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        {isLogin ? (
          <>¿No tienes cuenta?{' '}<Link href="/register" className="font-semibold text-accent hover:underline">Regístrate</Link></>
        ) : (
          <>¿Ya tienes cuenta?{' '}<Link href="/login" className="font-semibold text-accent hover:underline">Inicia sesión</Link></>
        )}
      </p>
    </AuthShell>
  );
};

export default AuthForm;
