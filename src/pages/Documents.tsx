import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Trash2, FileText, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch, API_URL, getAccessToken } from '../lib/api';
import { formatBytes } from '../lib/format';

interface Doc {
  _id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'deleting';
  chunkCount: number;
  errorMessage?: string;
  createdAt: string;
}

const statusColor: Record<string, string> = {
  deleting: "bg-amber-100 text-amber-800",
  pending: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  processing: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  completed: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  failed: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

function DocSkeleton() {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3">
        <div className="skeleton h-8 w-8 rounded-lg" />
        <div>
          <div className="skeleton mb-1.5 h-3.5 w-40 rounded" />
          <div className="skeleton h-3 w-24 rounded" />
        </div>
      </div>
      <div className="skeleton h-5 w-16 rounded-full" />
    </div>
  );
}

export default function Documents() {
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const res = await apiFetch<{ data: { documents: Doc[] } }>('/api/documents');
    setDocs(res.data.documents);
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const token = getAccessToken();
      const res = await fetch(`${API_URL}/api/documents`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        credentials: 'include',
        body: formData,
      });
      console.log('Upload response:', res);
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.message || 'Upload failed');
      }
      toast.success(`${file.name} uploaded — processing`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id: string, name: string) => {
    await apiFetch(`/api/documents/${id}`, { method: 'DELETE' });
    toast.success(`Deleted ${name}`);
    load();
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="mb-1 text-xl font-bold text-slate-800 dark:text-slate-100">Documents</h1>
      <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
        Upload PDFs, Word docs, text, markdown, CSV, or images — they're indexed for chat retrieval.
      </p>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleUpload(file);
        }}
        className={`mb-6 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed py-10 transition-colors ${
          dragOver
            ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
            : 'border-slate-300 bg-white text-slate-500 hover:border-brand-400 hover:text-brand-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
        }`}
      >
        <motion.div animate={uploading ? { rotate: 360 } : {}} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
          {uploading ? <Loader2 size={28} className="mb-2" /> : <Upload size={28} className="mb-2" />}
        </motion.div>
        <span className="text-sm font-medium">
          {uploading ? 'Uploading…' : 'Click or drag a file here to upload'}
        </span>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          disabled={uploading}
          onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
        />
      </label>

      <div className="space-y-2">
        {docs === null &&
          Array.from({ length: 3 }).map((_, i) => <DocSkeleton key={i} />)}

        <AnimatePresence initial={false}>
          {docs?.map((doc) => (
            <motion.div
              key={doc._id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-3">
                <FileText size={18} className="text-slate-400" />
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{doc.originalName}</p>
                  <p className="text-xs text-slate-400">
                    {formatBytes(doc.sizeBytes)}
                    {doc.status === 'completed' && ` · ${doc.chunkCount} chunks`}
                    {doc.status === 'failed' && doc.errorMessage && ` · ${doc.errorMessage}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${statusColor[doc.status]}`}>
                  {doc.status === 'processing' && <Loader2 size={11} className="animate-spin" />}
                  {doc.status}
                </span>
                <button onClick={() => handleDelete(doc._id, doc.originalName)} className="text-slate-400 hover:text-red-600">
                  <Trash2 size={16} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {docs?.length === 0 && (
          <p className="text-center text-sm text-slate-400">No documents uploaded yet.</p>
        )}
      </div>
    </div>
  );
}
