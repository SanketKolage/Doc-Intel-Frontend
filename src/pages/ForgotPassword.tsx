import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch, ApiError } from '../lib/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      setSent(true);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong');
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

        {sent ? (
          <div className="py-4 text-center">
            <Mail className="mx-auto mb-3 text-brand-500" size={32} />
            <p className="text-sm text-slate-600 dark:text-slate-300">
              If an account with that email exists, a password reset link has been sent.
            </p>
            <Link to="/login" className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
              Back to login
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
              Enter your email and we'll send you a reset link.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
                />
              </div>
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 disabled:opacity-50"
              >
                {loading ? 'Sending…' : 'Send reset link'}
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
