import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  Save,
  Trash2,
  RefreshCw,
  Bold,
  Italic,
  List,
  Quote,
  Code,
  Mail,
  Zap,
} from 'lucide-react';
import { ReplyDraftResult, ToneEnum } from '../types/reply_draft';

interface ReplyDraftWidgetProps {
  draft?: ReplyDraftResult | null;
  onGenerateDraft?: (tone: ToneEnum) => void;
  onSaveEdits?: (
    subject: string,
    bodyText: string,
    tone: ToneEnum
  ) => void;
  onSyncGmail?: () => void;
  onSendEmail?: () => void;
  onDiscardDraft?: () => void;
  isLoading?: boolean;
  requiresComposeConsent?: boolean;
}

export const ReplyDraftWidget: React.FC<ReplyDraftWidgetProps> = ({
  draft,
  onGenerateDraft,
  onSaveEdits,
  onSyncGmail,
  onSendEmail,
  onDiscardDraft,
  isLoading = false,
  requiresComposeConsent = false,
}) => {
  const [tone, setTone] = useState<ToneEnum>(
    draft?.tone || 'PROFESSIONAL'
  );
  const [subject, setSubject] = useState<string>(
    draft?.subject || ''
  );
  const [bodyText, setBodyText] = useState<string>(
    draft?.body_text || ''
  );
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [ghostSuggestion, setGhostSuggestion] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (draft) {
      setTone(draft.tone || 'PROFESSIONAL');
      setSubject(draft.subject || '');
      setBodyText(draft.body_text || '');
      setIsEditing(false);
      setGhostSuggestion(null);
    } else {
      setSubject('');
      setBodyText('');
      setIsEditing(false);
      setGhostSuggestion(null);
    }
  }, [draft]);

  // Dynamic ghost-text autocomplete when user types or pauses
  useEffect(() => {
    if (!draft || !bodyText) {
      setGhostSuggestion(null);
      return;
    }

    const trimmed = bodyText.trim();
    if (trimmed.endsWith('.') || trimmed.endsWith('?') || trimmed.endsWith('!')) {
      const candidates = [
        ' Please let me know if you need any additional clarification.',
        ' Looking forward to receiving the confirmed timeline from your team.',
        ' We appreciate your continued partnership and prompt attention to this matter.',
        ' I will follow up as soon as the deliverables are verified.',
      ];
      const selected = candidates[trimmed.length % candidates.length];
      setGhostSuggestion(selected);
    } else {
      setGhostSuggestion(null);
    }
  }, [bodyText, draft]);

  const handleGenerate = () => {
    if (onGenerateDraft) {
      onGenerateDraft(tone);
    }
  };

  const handleSave = () => {
    if (onSaveEdits) {
      onSaveEdits(subject, bodyText, tone);
      setIsEditing(false);
    }
  };

  const applyFormat = (prefix: string, suffix: string = '') => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = bodyText.substring(start, end);
    const replacement = `${prefix}${selected || 'text'}${suffix}`;
    const newBody = bodyText.substring(0, start) + replacement + bodyText.substring(end);

    setBodyText(newBody);
    setIsEditing(true);

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + (selected ? selected.length : 4));
    }, 0);
  };

  const insertQuickSnippet = (snippet: string) => {
    const el = textareaRef.current;
    const prefix = bodyText.length > 0 && !bodyText.endsWith('\n') ? '\n\n' : '';
    const newText = bodyText + prefix + snippet;
    setBodyText(newText);
    setIsEditing(true);
    setGhostSuggestion(null);
    if (el) {
      setTimeout(() => {
        el.focus();
        el.setSelectionRange(newText.length, newText.length);
      }, 0);
    }
  };

  const acceptGhostSuggestion = () => {
    if (!ghostSuggestion) return;
    const newText = bodyText + ghostSuggestion;
    setBodyText(newText);
    setGhostSuggestion(null);
    setIsEditing(true);
    if (textareaRef.current) {
      setTimeout(() => {
        textareaRef.current?.focus();
        textareaRef.current?.setSelectionRange(newText.length, newText.length);
      }, 0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab' && ghostSuggestion) {
      e.preventDefault();
      acceptGhostSuggestion();
    }
  };

  return (
    <div className="glass accent-top rounded-2xl p-4 sm:p-5 space-y-4 text-slate-100 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold tracking-tight text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              AI Copilot & Reply Workspace
            </h3>
            <span className="text-[10px] bg-indigo-500/15 text-indigo-300 tabular-mono px-2 py-0.5 rounded-full border border-indigo-500/30">
              Copilot 2.0
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Rich-text drafting with tab autocomplete and human-in-the-loop consent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tone Selector Pills */}
          <div className="segmented">
            {(['PROFESSIONAL', 'CONCISE', 'URGENT', 'EMPATHETIC'] as ToneEnum[]).map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTone(t);
                  if (onGenerateDraft) {
                    onGenerateDraft(t);
                  }
                }}
                disabled={isLoading}
                className={`text-[11px] px-2.5 py-1 rounded-md font-medium transition-all duration-200 ${
                  tone === t
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/35 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.charAt(0) + t.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <button
            onClick={handleGenerate}
            disabled={isLoading}
            className="btn-primary text-xs px-3 py-1.5"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-3 h-3 animate-spin" />
                <span>Drafting...</span>
              </>
            ) : (
              <>
                <Zap className="w-3 h-3" />
                <span>Regenerate</span>
              </>
            )}
          </button>
        </div>
      </div>

      {requiresComposeConsent && (
        <div className="bg-amber-950/30 border border-amber-500/30 p-3 rounded-xl text-xs text-amber-200 flex items-center justify-between">
          <span>Gmail compose scope is required to sync or send emails.</span>
          <a
            href={`${import.meta.env.VITE_API_BASE_URL ?? ''}/api/v1/auth/google/authorize-compose`}
            className="btn-primary px-3 py-1 ml-2 text-xs"
          >
            Authorize Scope
          </a>
        </div>
      )}

      {draft ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 glass-inset px-3 py-2 rounded-xl">
            <span>
              Status:{' '}
              <strong className="text-sky-300 uppercase tabular-mono tracking-wider">
                {draft.status}
              </strong>
            </span>
            <span>
              Recipient:{' '}
              <strong className="text-slate-200 tabular-mono">
                {draft.recipient_email}
              </strong>
            </span>
          </div>

          <div className="space-y-2">
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                Subject Line
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setIsEditing(true);
                }}
                className="w-full glass-inset rounded-xl text-xs p-2.5 text-white focus:outline-none focus:border-sky-500/60 transition"
              />
            </div>

            {/* Rich-Text Formatting Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 bg-[#0c0c0f] p-2 rounded-t-lg border border-white/[0.06] border-b-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyFormat('**', '**')}
                  title="Bold"
                  className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] transition"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('*', '*')}
                  title="Italic"
                  className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] transition"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('\n- ')}
                  title="Bullet List"
                  className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] transition"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('\n> ')}
                  title="Quote"
                  className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] transition"
                >
                  <Quote className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('`', '`')}
                  title="Code snippet"
                  className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] transition font-mono"
                >
                  <Code className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quick AI Suggestions Chips */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => insertQuickSnippet("Thank you for the update. I have confirmed receipt and reviewed the details.")}
                  className="text-[10px] bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 border border-white/[0.06] px-2.5 py-1 rounded-md transition"
                >
                  + Confirm Receipt
                </button>
                <button
                  type="button"
                  onClick={() => insertQuickSnippet("Could you please provide the estimated timeline for delivery?")}
                  className="text-[10px] bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 border border-white/[0.06] px-2.5 py-1 rounded-md transition"
                >
                  + Request Timeline
                </button>
                <button
                  type="button"
                  onClick={() => insertQuickSnippet("The proposed invoice items have been reviewed and approved for processing.")}
                  className="text-[10px] bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/25 px-2.5 py-1 rounded-md transition"
                >
                  + Approve
                </button>
              </div>
            </div>

            {/* Editor Area with Ghost Text */}
            <div className="relative">
              <textarea
                ref={textareaRef}
                rows={7}
                value={bodyText}
                onKeyDown={handleKeyDown}
                onChange={(e) => {
                  setBodyText(e.target.value);
                  setIsEditing(true);
                }}
                className="w-full glass-inset rounded-b-xl text-xs p-3 text-white focus:outline-none focus:border-sky-500/60 font-mono leading-relaxed"
                placeholder="Draft body content with AI copilot assistance..."
              />

              {/* Ghost-Text Autocomplete Floating Badge */}
              {ghostSuggestion && (
                <div className="mt-1.5 flex items-center justify-between bg-indigo-500/10 border border-indigo-500/30 px-3 py-1.5 rounded-xl text-xs text-indigo-200">
                  <div className="flex items-center gap-2 truncate max-w-[80%]">
                    <span className="text-[10px] uppercase tabular-mono font-bold text-indigo-300 bg-indigo-500/20 px-1.5 py-0.5 rounded border border-indigo-500/30">
                      Tab Auto
                    </span>
                    <span className="italic text-indigo-200 truncate">
                      "{ghostSuggestion.trim()}"
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={acceptGhostSuggestion}
                    className="text-[11px] bg-indigo-500 hover:bg-indigo-400 text-white font-medium px-2.5 py-1 rounded-md transition shrink-0 ml-2 shadow-sm active:scale-[0.99] flex items-center gap-1"
                  >
                    <span>Accept</span>
                    <kbd className="text-[9px] bg-white/[0.2] px-1 py-0.2 rounded tabular-mono">Tab</kbd>
                  </button>
                </div>
              )}
            </div>
          </div>

          {draft.rationale_and_provenance && draft.rationale_and_provenance.length > 0 && (
            <div className="glass-inset rounded-xl p-3 space-y-1 text-xs">
              <span className="font-medium text-slate-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                AI Context Rationale & Provenance:
              </span>
              <ul className="list-disc list-inside text-slate-400 space-y-0.5">
                {draft.rationale_and_provenance.map((item, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-200">[{item.source_type}]</strong>{' '}
                    {item.description}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t hairline pt-3">
            <button
              onClick={onDiscardDraft}
              className="text-xs text-slate-400 hover:text-rose-400 border border-white/[0.06] hover:border-rose-500/30 px-3 py-1.5 rounded-lg transition flex items-center gap-1.5"
            >
              <Trash2 className="w-3 h-3" />
              <span>Discard</span>
            </button>

            <div className="flex items-center gap-2">
              {isEditing && (
                <button
                  onClick={handleSave}
                  className="btn-ghost text-xs px-3 py-1.5"
                >
                  <Save className="w-3 h-3" />
                  <span>Save Edits</span>
                </button>
              )}

              <button
                onClick={onSyncGmail}
                disabled={requiresComposeConsent}
                className="btn-ghost text-xs px-3 py-1.5 disabled:opacity-50"
              >
                <Mail className="w-3 h-3 text-sky-400" />
                <span>Sync to Gmail</span>
              </button>

              <button
                onClick={onSendEmail}
                disabled={requiresComposeConsent}
                className="btn-primary text-xs px-4 py-1.5 disabled:opacity-50"
              >
                <Send className="w-3 h-3" />
                <span>Approve & Send</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-10 text-slate-500 text-xs space-y-1.5">
          <p>No AI reply draft generated yet.</p>
          <p>Click <strong className="text-sky-400">Regenerate</strong> to generate a context-aware response.</p>
        </div>
      )}
    </div>
  );
};
