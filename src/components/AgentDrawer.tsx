import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Plus, Send, Sparkles, X } from 'lucide-react';
import { askCareerAgent, buildProfileSnapshot } from '../services/careerApi';
import type { AgentMessage, AgentProposedAction, StudentProfile } from '../types/career';

interface AgentDrawerProps {
  isOpen: boolean;
  prefillPrompt?: string;
  profile: StudentProfile;
  onClose: () => void;
  onApplyAction: (action: AgentProposedAction) => void;
}

export const AgentDrawer: React.FC<AgentDrawerProps> = ({
  isOpen,
  prefillPrompt,
  profile,
  onClose,
  onApplyAction,
}) => {
  const buildWelcomeMessage = (p: StudentProfile): AgentMessage => ({
    id: `welcome-${p.id}`,
    role: 'assistant',
    timestamp: 'Now',
    text: `Hi ${p.name.split(' ')[0]}, I'm connected to your entire Career OS—your ${p.stage} stage, your ${p.careerGoal} goal, ${p.skills.length} tracked skills, and ${p.projects.length} projects. Ask me anything, and I'll tailor advice or propose direct updates you control.`,
    followUpPrompts: [
      'What should I study and build this weekend?',
      'Am I ready for my next hackathon or internship?',
      'How do I explain my projects without formal experience?',
    ],
  });

  const [messages, setMessages] = useState<AgentMessage[]>(() => [buildWelcomeMessage(profile)]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([buildWelcomeMessage(profile)]);
    setError(null);
  }, [profile.id]);

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
    }
  }, [prefillPrompt]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!isOpen) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: AgentMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await askCareerAgent({
        message: trimmed,
        osSnapshot: buildProfileSnapshot(profile),
        history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
      });

      const assistantMsg: AgentMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        followUpPrompts: res.followUpPrompts,
        proposedActions: res.proposedActions,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Career Agent.');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAction = (msgId: string, actionIdx: number, action: AgentProposedAction) => {
    onApplyAction(action);
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.proposedActions) return m;
        return {
          ...m,
          proposedActions: m.proposedActions.map((a, idx) =>
            idx === actionIdx ? { ...a, applied: true } : a,
          ),
        };
      }),
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-label="Personal AI Career Agent"
        className="w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Personal Career Agent</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Synced with {profile.name} · {profile.careerGoal}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Career Agent"
            className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`space-y-2.5 ${msg.role === 'user' ? 'flex flex-col items-end' : ''}`}
            >
              <div
                className={`max-w-[92%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                }`}
              >
                {msg.text}
              </div>

              {msg.proposedActions && msg.proposedActions.length > 0 && (
                <div className="w-full space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Proposed OS Updates (You Approve):
                  </p>
                  {msg.proposedActions.map((act, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {act.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {act.detail}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={act.applied}
                        onClick={() => handleApproveAction(msg.id, idx, act)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                          act.applied
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {act.applied ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        <span>{act.applied ? 'Added' : 'Approve & Add'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {msg.role === 'assistant' && msg.followUpPrompts && msg.followUpPrompts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {msg.followUpPrompts.map((fp, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessage(fp)}
                      className="px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-blue-500 transition-colors text-left"
                    >
                      {fp}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>Thinking with your Career OS context...</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about streams, skills, projects, or internships..."
            className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message to Career Agent"
            className="p-2.5 text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
