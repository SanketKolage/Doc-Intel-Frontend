import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, FileText, BadgeCheck, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch, streamChat } from '../lib/api';

interface Source {
  documentName: string;
  documentId: string;
  chunkIndex: number;
  page?: number;
  relevanceScore: number;
  excerpt: string;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
  evidenceConfidence?: 'high' | 'medium' | 'low' | 'none';
  streaming?: boolean;
  agentTrace?: string[];
}

interface ConversationSummary {
  _id: string;
  title: string;
  updatedAt: string;
}

const confidenceColor: Record<string, string> = {
  high: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  low: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  none: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
};

function TypingDots() {
  return (
    <div className="flex gap-1 px-1 py-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-slate-400"
          animate={{ y: [0, -4, 0] }}
          transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }}
        />
      ))}
    </div>
  );
}

export default function Chat() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<'chat' | 'agent'>('agent');
  const [allowExternalModel, setAllowExternalModel] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = async () => {
    const res = await apiFetch<{ data: { conversations: ConversationSummary[] } }>('/api/conversations');
    setConversations(res.data.conversations);
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns]);

  const openConversation = async (id: string) => {
    const res = await apiFetch<{ data: { messages: any[] } }>(`/api/conversations/${id}`);
    setConversationId(id);
    setTurns(
      res.data.messages.map((m) => ({
        role: m.role,
        content: m.content,
        sources: m.sources,
        evidenceConfidence: m.evidenceConfidence,
        agentTrace: m.agentTrace,
      }))
    );
  };

  const newConversation = () => {
    setConversationId(undefined);
    setTurns([]);
  };

  const send = async () => {
    if (!input.trim() || sending) return;
    const question = input.trim();
    setInput('');
    setTurns((t) => [...t, { role: 'user', content: question }, { role: 'assistant', content: '', streaming: true }]);
    setSending(true);

    try {
      await streamChat({ question, conversationId, includeSources: mode === 'agent', allowExternalModel: mode === 'agent' && allowExternalModel, mode }, (event) => {
        if (event.type === 'meta') {
          setConversationId(event.data.conversationId);
          void loadConversations();
        } else if (event.type === 'sources') {
          setTurns(t => t.map((turn, i) => i === t.length - 1 ? { ...turn, sources: event.data.sources, evidenceConfidence: event.data.evidenceConfidence, agentTrace: event.data.agentTrace } : turn));
        } else if (event.type === 'chunk') {
          setTurns((t) => {
            const copy = [...t];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = { ...last, content: last.content + event.data.text };
            return copy;
          });
        } else if (event.type === 'done') {
          setTurns((t) => {
            const copy = [...t];
            copy[copy.length - 1] = { ...copy[copy.length - 1], streaming: false };
            return copy;
          });
          void loadConversations();
        } else if (event.type === 'error') {
          toast.error(event.data.message || 'Chat generation failed');
          setTurns((t) => {
            const copy = [...t];
            copy[copy.length - 1] = { ...copy[copy.length - 1], streaming: false };
            return copy;
          });
        }
      });
    } catch (err) {
      toast.error('Something went wrong sending that message.');
      setTurns((t) => {
        const copy = [...t];
        copy[copy.length - 1] = { ...copy[copy.length - 1], streaming: false };
        return copy;
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-screen">
      <div className="w-72 border-r border-slate-200 bg-white/80 p-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={newConversation}
          disabled={sending}
          className="mb-3 w-full rounded-xl bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/20"
        >
          + New chat
        </motion.button>
        <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
          History
        </div>
        <div className="space-y-1 overflow-y-auto">
          {conversations.map((c) => (
            <button
              key={c._id}
              onClick={() => openConversation(c._id)}
              disabled={sending}
              className={`block w-full truncate rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                conversationId === c._id
                  ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100 dark:bg-brand-900/40 dark:text-brand-300 dark:ring-brand-800/50'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white/80 px-6 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
          <h2 className="font-semibold text-slate-800 dark:text-slate-100">Chat</h2>
          <label className="flex items-center gap-2 text-sm">
            <span>Mode</span>
            <select aria-label="Chat mode" disabled={sending} value={mode} onChange={e => setMode(e.target.value === 'agent' ? 'agent' : 'chat')} className="rounded-lg border border-slate-300 bg-transparent p-2 dark:border-slate-700">
              <option value="chat">General chat</option><option value="agent">Document agent</option>
            </select>
          </label>
        </div>

        {mode === 'agent' && <label className="flex items-start gap-2 border-b border-slate-200 px-6 py-2 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
          <input type="checkbox" checked={allowExternalModel} disabled={sending} onChange={e => setAllowExternalModel(e.target.checked)} className="mt-0.5" />
          Use free hosted AI (OpenRouter). Sends your question and selected document excerpts to the external provider; leave off for local evidence-only responses.
        </label>}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {turns.length === 0 && (
            <div className="mt-16 flex flex-col items-center text-center text-slate-400">
              <Sparkles size={28} className="mb-2 text-brand-400" />
              <p className="text-sm">Ask anything — everyday questions or real decisions you're weighing.</p>
            </div>
          )}
          <div className="mx-auto max-w-2xl space-y-4">
            <AnimatePresence initial={false}>
              {turns.map((turn, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={turn.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                      turn.role === 'user'
                        ? 'bg-gradient-to-br from-brand-600 to-purple-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {turn.streaming && !turn.content ? (
                      <TypingDots />
                    ) : (
                      <p className="whitespace-pre-wrap">{turn.content}</p>
                    )}

                    {turn.role === 'assistant' && turn.sources && turn.sources.length > 0 && (
                      <details className="mt-3 border-t border-slate-200 pt-2 dark:border-slate-700">
                        <summary className="cursor-pointer font-medium"><FileText size={13} className="inline mr-1" /> Sources ({turn.sources.length})</summary>
                        {turn.sources.map((source, index) => <div key={source.documentId + ':' + source.chunkIndex + ':' + index} className="mt-2 text-xs">
                          <strong>[{index + 1}] {source.documentName} · {source.page ? 'Page ' + source.page : 'Chunk ' + (source.chunkIndex + 1)}</strong>
                          <p className="whitespace-pre-wrap">{source.excerpt}</p>
                        </div>)}
                      </details>
                    )}
                    {turn.agentTrace && turn.agentTrace.length > 0 && (
                      <details className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                        <summary className="cursor-pointer">Agent activity</summary>
                        <ol className="mt-1 list-decimal pl-5">{turn.agentTrace.map((step, index) => <li key={index}>{step.replace(/_/g, ' ')}</li>)}</ol>
                      </details>
                    )}
                    {turn.role === 'assistant' && turn.evidenceConfidence && turn.evidenceConfidence !== 'none' && (
                      <span
                        className={`mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${confidenceColor[turn.evidenceConfidence]}`}
                      >
                        <BadgeCheck size={12} />
                        {turn.evidenceConfidence} confidence
                      </span>
                    )}

                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            <div ref={bottomRef} />
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex max-w-2xl items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Type a message…"
              className="flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={send}
              disabled={sending}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-purple-600 text-white disabled:opacity-50"
            >
              <Send size={16} />
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
}
