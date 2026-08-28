import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageSquare, FileText, ListChecks, Send } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';

export default function Dashboard() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({ conversations: 0, documents: 0, decisions: 0 });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const [convos, docs, decisions] = await Promise.all([
        apiFetch<{ data: { conversations: any[] } }>('/api/conversations'),
        apiFetch<{ data: { documents: any[] } }>('/api/documents'),
        apiFetch<{ data: { decisions: any[] } }>('/api/decisions'),
      ]);
      setCounts({
        conversations: convos.data.conversations.length,
        documents: docs.data.documents.length,
        decisions: decisions.data.decisions.length,
      });
      setLoaded(true);
    })();
  }, []);

  const cards = [
    { label: 'Conversations', value: counts.conversations, icon: MessageSquare, to: '/chat', gradient: 'from-brand-500 to-indigo-500' },
    { label: 'Documents', value: counts.documents, icon: FileText, to: '/documents', gradient: 'from-purple-500 to-pink-500' },
    { label: 'Decisions tracked', value: counts.decisions, icon: ListChecks, to: '/decisions', gradient: 'from-emerald-500 to-teal-500' },
  ];

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="mb-1 text-xl font-bold text-slate-800 dark:text-slate-100">
          Welcome back, {user?.name?.split(' ')[0]}
        </h1>
        <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">Here's what's in your DocIntel workspace.</p>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, to, gradient }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <Link
              to={to}
              className="group block rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
            >
              <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} text-white`}>
                <Icon size={18} />
              </div>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                {loaded ? value : <span className="skeleton inline-block h-7 w-8 rounded" />}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
            </Link>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          <Send size={14} className="text-brand-600 dark:text-brand-400" /> Quick start
        </h2>
        <ul className="space-y-1 text-sm text-slate-500 dark:text-slate-400">
          <li>1. Upload a document you want DocIntel to reason about.</li>
          <li>2. Start a chat — ask anything from a quick question to a real decision you're weighing.</li>
          <li>3. Need to actually say something to someone? Try the Communication Assistant.</li>
          <li>4. Log any real decision to track what you did and how it turned out.</li>
        </ul>
      </motion.div>
    </div>
  );
}
