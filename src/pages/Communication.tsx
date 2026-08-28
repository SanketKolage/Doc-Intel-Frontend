import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Clock, Copy, Check, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch, ApiError } from '../lib/api';

type Channel = 'email' | 'whatsapp' | 'sms' | 'face_to_face_script' | 'phone_script';
type Tone = 'friendly' | 'formal' | 'assertive' | 'empathetic';

interface DraftVariant {
  tone: Tone;
  subject?: string;
  body: string;
}

interface TimingAdvice {
  recommendedChannel: string;
  recommendedTiming: string;
  reasoning: string;
  shouldWaitOrActNow: 'wait' | 'act_now';
}

const channels: { value: Channel; label: string }[] = [
  { value: 'email', label: 'Email' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'sms', label: 'SMS' },
  { value: 'face_to_face_script', label: 'In-person script' },
  { value: 'phone_script', label: 'Phone script' },
];
const tones: Tone[] = ['friendly', 'formal', 'assertive', 'empathetic'];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export default function Communication() {
  const [context, setContext] = useState('');
  const [channel, setChannel] = useState<Channel>('email');
  const [selectedTones, setSelectedTones] = useState<Tone[]>(['friendly', 'assertive']);
  const [drafts, setDrafts] = useState<DraftVariant[] | null>(null);
  const [timing, setTiming] = useState<TimingAdvice | null>(null);
  const [draftLoading, setDraftLoading] = useState(false);
  const [timingLoading, setTimingLoading] = useState(false);

  const toggleTone = (t: Tone) => {
    setSelectedTones((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));
  };

  const generateDrafts = async () => {
    if (!context.trim() || selectedTones.length === 0) return;
    setDraftLoading(true);
    setDrafts(null);
    try {
      const res = await apiFetch<{ data: { drafts: DraftVariant[] } }>('/api/communication/draft', {
        method: 'POST',
        body: JSON.stringify({ context, channel, tones: selectedTones }),
      });
      setDrafts(res.data.drafts);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not generate drafts');
    } finally {
      setDraftLoading(false);
    }
  };

  const getTimingAdvice = async () => {
    if (!context.trim()) return;
    setTimingLoading(true);
    setTiming(null);
    try {
      const res = await apiFetch<{ data: { advice: TimingAdvice } }>('/api/communication/timing', {
        method: 'POST',
        body: JSON.stringify({ context }),
      });
      setTiming(res.data.advice);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not get timing advice');
    } finally {
      setTimingLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <h1 className="mb-1 text-xl font-bold text-slate-800 dark:text-slate-100">Communication Assistant</h1>
      <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
        Describe the situation once — draft the message in the tone(s) you need, and get advice on when/how to send it.
      </p>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Situation</label>
        <textarea
          value={context}
          onChange={(e) => setContext(e.target.value)}
          rows={3}
          placeholder="e.g. My manager keeps taking credit for my work in team meetings. I want to raise it without it turning into a conflict."
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Channel</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as Channel)}
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {channels.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Tone(s)</label>
            <div className="flex gap-1.5">
              {tones.map((t) => (
                <button
                  key={t}
                  onClick={() => toggleTone(t)}
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    selectedTones.includes(t)
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={generateDrafts}
            disabled={draftLoading || !context.trim()}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-purple-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {draftLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            Draft messages
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={getTimingAdvice}
            disabled={timingLoading || !context.trim()}
            className="flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {timingLoading ? <Loader2 size={14} className="animate-spin" /> : <Clock size={14} />}
            When should I send this?
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {timing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
              <Clock size={14} />
              {timing.recommendedChannel} · {timing.recommendedTiming}
              <span className="ml-auto rounded-full bg-amber-200 px-2 py-0.5 text-xs dark:bg-amber-900/60">
                {timing.shouldWaitOrActNow === 'act_now' ? 'Act now' : 'Wait'}
              </span>
            </div>
            <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">{timing.reasoning}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {drafts && (
          <div className="mt-4 space-y-3">
            {drafts.map((d, i) => (
              <motion.div
                key={d.tone}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium capitalize text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                    {d.tone}
                  </span>
                  <CopyButton text={d.subject ? `Subject: ${d.subject}\n\n${d.body}` : d.body} />
                </div>
                {d.subject && <p className="mb-1 text-sm font-medium text-slate-700 dark:text-slate-200">{d.subject}</p>}
                <p className="whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{d.body}</p>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
