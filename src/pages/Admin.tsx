import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, FileText, MessageSquare, ListChecks, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch } from '../lib/api';

interface Analytics {
  totalUsers: number;
  totalDocuments: number;
  totalConversations: number;
  totalMessages: number;
  totalDecisions: number;
}

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export default function Admin() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);

  const load = async () => {
    const [a, u] = await Promise.all([
      apiFetch<{ data: { analytics: Analytics } }>('/api/admin/analytics'),
      apiFetch<{ data: { users: AdminUser[] } }>('/api/admin/users'),
    ]);
    setAnalytics(a.data.analytics);
    setUsers(u.data.users);
  };

  useEffect(() => {
    load();
  }, []);

  const setRole = async (id: string, role: 'user' | 'admin') => {
    await apiFetch(`/api/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
    toast.success(`Role updated to ${role}`);
    load();
  };

  const deleteUser = async (id: string) => {
    if (!confirm('Delete this user and all their data? This cannot be undone.')) return;
    await apiFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
    toast.success('User deleted');
    load();
  };

  const stats = analytics
    ? [
        { label: 'Users', value: analytics.totalUsers, icon: Users, gradient: 'from-brand-500 to-indigo-500' },
        { label: 'Documents', value: analytics.totalDocuments, icon: FileText, gradient: 'from-purple-500 to-pink-500' },
        { label: 'Conversations', value: analytics.totalConversations, icon: MessageSquare, gradient: 'from-emerald-500 to-teal-500' },
        { label: 'Decisions', value: analytics.totalDecisions, icon: ListChecks, gradient: 'from-amber-500 to-orange-500' },
      ]
    : [];

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="mb-6 text-xl font-bold text-slate-800 dark:text-slate-100">Admin</h1>

      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, gradient }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className={`mb-2 flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br ${gradient} text-white`}>
              <Icon size={14} />
            </div>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
          </motion.div>
        ))}
      </div>

      <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Users</h2>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Role</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => (
              <motion.tr
                key={u._id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
                className="border-t border-slate-100 dark:border-slate-800"
              >
                <td className="px-4 py-2 text-slate-800 dark:text-slate-100">{u.name}</td>
                <td className="px-4 py-2 text-slate-500 dark:text-slate-400">{u.email}</td>
                <td className="px-4 py-2">
                  <select
                    value={u.role}
                    onChange={(e) => setRole(u._id, e.target.value as 'user' | 'admin')}
                    className="rounded-lg border border-slate-300 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td className="px-4 py-2 text-right">
                  <button onClick={() => deleteUser(u._id)} className="text-slate-400 hover:text-red-600">
                    <Trash2 size={14} />
                  </button>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
