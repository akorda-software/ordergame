"use client";

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertCircle, FiCheckCircle, FiLock, FiLogOut } from 'react-icons/fi';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { emptyStats, loadStats, type Stats } from '@/lib/stats';
import { AuthShell } from '@/components/AuthShell';
import { StatsPanel } from '@/components/StatsPanel';

export default function ProfilePage() {
  const { user, signOut, loading } = useAuth();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [changing, setChanging] = useState(false);
  const [stats, setStats] = useState<Stats>(emptyStats);
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => setStats(loadStats()), []);

  if (loading || !user) {
    return (
      <AuthShell>
        <div className="flex justify-center py-6">
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-accent/30 border-t-accent" />
        </div>
      </AuthShell>
    );
  }

  const displayName = (user.user_metadata?.name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Jugador') as string;

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setChanging(true);
    // Primero, reautenticar al usuario
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email as string,
      password: oldPassword,
    });
    if (signInError) {
      setError('La contraseña actual es incorrecta.');
      setChanging(false);
      return;
    }
    // Ahora, cambiar la contraseña
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    if (updateError) {
      setError('Error al cambiar la contraseña.');
    } else {
      setSuccess('¡Contraseña cambiada correctamente!');
      setOldPassword('');
      setNewPassword('');
    }
    setChanging(false);
  };

  return (
    <AuthShell wide>
      <div className="flex flex-col items-center text-center">
        <div className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-500 font-display text-4xl font-bold text-white shadow-[0_14px_34px_-8px_rgb(168_85_247/0.75)]">
          {displayName.charAt(0).toUpperCase()}
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold">{displayName}</h1>
        <p className="text-sm text-muted">{user.email}</p>
      </div>

      <section className="mt-7 rounded-2xl bg-fg/[0.04] p-5">
        <StatsPanel stats={stats} />
      </section>

      <form onSubmit={handleChangePassword} className="mt-7 flex flex-col gap-3.5">
        <h2 className="font-display text-lg font-semibold">Cambiar contraseña</h2>
        <div className="relative">
          <FiLock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input type="password" placeholder="Contraseña actual" autoComplete="current-password" value={oldPassword} onChange={e => setOldPassword(e.target.value)} required className="field pl-11" />
        </div>
        <div className="relative">
          <FiLock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input type="password" placeholder="Nueva contraseña" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={6} className="field pl-11" />
        </div>

        <AnimatePresence>
          {(error || success) && (
            <motion.div
              role="status"
              className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm ${error ? 'bg-bad/10 text-bad' : 'bg-ok/10 text-ok'}`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              {error ? <FiAlertCircle className="mt-0.5 flex-none" /> : <FiCheckCircle className="mt-0.5 flex-none" />}
              {error ?? success}
            </motion.div>
          )}
        </AnimatePresence>

        <button type="submit" disabled={changing} className="btn btn-primary w-full">
          {changing ? 'Cambiando…' : 'Cambiar contraseña'}
        </button>
      </form>

      <button onClick={handleSignOut} className="btn btn-ghost mt-3 w-full text-bad">
        <FiLogOut /> Cerrar sesión
      </button>
    </AuthShell>
  );
}
