import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch, ApiError } from '../lib/api';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') ?? '';
  const [newPassword, setNewPassword] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      toast.error('Missing or invalid reset link');
      return;
    }
    setLoading(true);
    try {
      await apiFetch('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword }) });
      setDone(true);
      toast.success('Password reset — please log in');
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Reset failed — the link may have expired');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 dark:bg-slate-950">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-72 w-72 animate-blob rounded-full bg-brand-300/40 blur-3xl dark:bg-brand-700/20" />
        <div className="absolute -bottom-20 -right-10 h-72 w-72 animate-blob rounded-full bg-purple-300/40 blur-3xl [animation-delay:2s] dark:bg-purple-700/20" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="glass relative w-full max-w-sm rounded-3xl border border-white/40 p-8 shadow-xl dark:border-white/10"
      >
        <div className="mb-1 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-purple-500 text-white">
            <Sparkles size={16} />
          </div>
          <h1 className="text-xl font-bold text-brand-700 dark:text-brand-300">DocIntel</h1>
        </div>

        {done ? (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto mb-3 text-green-500" size={32} />
            <p className="text-sm text-slate-600 dark:text-slate-300">Password reset. Redirecting to login…</p>
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">Choose a new password.</p>
            {!token && (
              <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/40 dark:text-red-400">
                This link is missing its reset token. Request a new one from the forgot-password page.
              </p>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">New password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
                />
                <p className="mt-1 text-xs text-slate-400">8+ characters, with uppercase, lowercase, and a number.</p>
              </div>
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading || !token}
                className="w-full rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 disabled:opacity-50"
              >
                {loading ? 'Resetting…' : 'Reset password'}
              </motion.button>
            </form>
            <p className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
              <Link to="/login" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
                Back to login
              </Link>
            </p>
          </>
        )}
      </motion.div>
    </div>
  );
}
