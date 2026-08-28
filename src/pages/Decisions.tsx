import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ListChecks, CheckCircle2, Circle, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch } from '../lib/api';

interface Decision {
  _id: string;
  problem: string;
  advice: string;
  userAction?: string;
  outcome?: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export default function Decisions() {
  const [decisions, setDecisions] = useState<Decision[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [problem, setProblem] = useState('');
  const [advice, setAdvice] = useState('');
  const [editing, setEditing] = useState<Record<string, { userAction: string; outcome: string }>>({});

  const load = async () => {
    const res = await apiFetch<{ data: { decisions: Decision[] } }>('/api/decisions');
    setDecisions(res.data.decisions);
  };

  useEffect(() => {
    load();
  }, []);

  const createDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!problem.trim() || !advice.trim()) return;
    await apiFetch('/api/decisions', { method: 'POST', body: JSON.stringify({ problem, advice }) });
    toast.success('Decision logged');
    setProblem('');
    setAdvice('');
    setShowForm(false);
    load();
  };

  const saveOutcome = async (id: string) => {
    const draft = editing[id];
    if (!draft) return;
    await apiFetch(`/api/decisions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ userAction: draft.userAction, outcome: draft.outcome, status: 'resolved' }),
    });
    toast.success('Marked resolved');
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/api/decisions/${id}`, { method: 'DELETE' });
    toast.success('Decision removed');
    load();
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mb-1 text-xl font-bold text-slate-800 dark:text-slate-100">Decision Timeline</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Track what you decided, what you did, and how it turned out.</p>
        </div>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowForm((s) => !s)}
          className="rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 px-4 py-2 text-sm font-semibold text-white"
        >
          + Log a decision
        </motion.button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={createDecision}
            className="mb-6 space-y-3 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Problem / situation</label>
              <textarea
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Advice / plan</label>
              <textarea
                value={advice}
                onChange={(e) => setAdvice(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Save
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {decisions === null &&
          Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="skeleton mb-2 h-4 w-2/3 rounded" />
              <div className="skeleton h-3 w-1/2 rounded" />
            </div>
          ))}

        <AnimatePresence initial={false}>
          {decisions?.map((d) => (
            <motion.div
              key={d._id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-2 flex items-start justify-between">
                <div className="flex items-start gap-2">
                  {d.status === 'resolved' ? (
                    <CheckCircle2 size={16} className="mt-0.5 text-green-600" />
                  ) : (
                    <Circle size={16} className="mt-0.5 text-slate-300" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{d.problem}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{d.advice}</p>
                  </div>
                </div>
                <button onClick={() => remove(d._id)} className="text-slate-400 hover:text-red-600">
                  <Trash2 size={14} />
                </button>
              </div>

              {d.status === 'resolved' ? (
                <div className="ml-6 mt-2 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  {d.userAction && <p><span className="font-medium text-slate-600 dark:text-slate-300">What you did:</span> {d.userAction}</p>}
                  {d.outcome && <p><span className="font-medium text-slate-600 dark:text-slate-300">Outcome:</span> {d.outcome}</p>}
                </div>
              ) : (
                <div className="ml-6 mt-2 space-y-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                  <input
                    placeholder="What did you end up doing?"
                    value={editing[d._id]?.userAction ?? ''}
                    onChange={(e) =>
                      setEditing((s) => ({ ...s, [d._id]: { ...s[d._id], userAction: e.target.value, outcome: s[d._id]?.outcome ?? '' } }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <input
                    placeholder="How did it go?"
                    value={editing[d._id]?.outcome ?? ''}
                    onChange={(e) =>
                      setEditing((s) => ({ ...s, [d._id]: { ...s[d._id], outcome: e.target.value, userAction: s[d._id]?.userAction ?? '' } }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <button
                    onClick={() => saveOutcome(d._id)}
                    className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-medium text-white hover:bg-slate-900 dark:bg-slate-700"
                  >
                    Mark resolved
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {decisions?.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-400 dark:border-slate-700">
            <ListChecks className="mx-auto mb-2" size={24} />
            No decisions logged yet.
          </div>
        )}
      </div>
    </div>
  );
}
