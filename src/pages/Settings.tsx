import { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Save } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { apiFetch, ApiError } from '../lib/api';

export default function Settings() {
  const { user, refresh } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [communicationStyle, setCommunicationStyle] = useState(
    (user?.preferences?.communicationStyle as string) ?? 'balanced'
  );
  const [riskTolerance, setRiskTolerance] = useState((user?.preferences?.riskTolerance as string) ?? 'medium');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await apiFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name, preferences: { communicationStyle, riskTolerance } }),
      });
      await refresh();
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-6 py-8">
      <h1 className="mb-1 text-xl font-bold text-slate-800 dark:text-slate-100">Settings</h1>
      <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
        These preferences shape how DocIntel tailors its tone and risk framing to you.
      </p>

      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Preferred communication style
          </label>
          <div className="flex flex-wrap gap-2">
            {['friendly', 'formal', 'assertive', 'empathetic', 'balanced'].map((style) => (
              <button
                key={style}
                onClick={() => setCommunicationStyle(style)}
                className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  communicationStyle === style
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Risk tolerance</label>
          <div className="flex gap-2">
            {['low', 'medium', 'high'].map((level) => (
              <button
                key={level}
                onClick={() => setRiskTolerance(level)}
                className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  riskTolerance === level
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Save size={14} />
          {saving ? 'Saving…' : 'Save changes'}
        </motion.button>
      </div>
    </div>
  );
}
