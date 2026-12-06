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
    <div className="rounded border border-outline-variant bg-surface-container-lowest p-4 sm:p-5 space-y-4 text-on-surface font-body">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-headline text-xs font-semibold tracking-tight text-on-surface flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              AI Copilot &amp; Reply Workspace
            </h3>
            <span className="text-[10px] bg-primary-soft text-on-primary-soft tabular-mono px-2 py-0.5 rounded">
              Copilot 2.0
            </span>
          </div>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Rich-text drafting with tab autocomplete and human-in-the-loop consent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tone Selector Pills */}
          <div className="inline-flex gap-1 rounded bg-surface-container-low p-0.5 border border-outline-variant">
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
                className={`text-[11px] px-2.5 py-1 rounded font-medium transition-colors ${tone === t
                  ? 'bg-surface-container-lowest text-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
                  }`}
              >
                {t.charAt(0) + t.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <button
            onClick={handleGenerate}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded bg-primary hover:bg-primary-container text-on-primary text-xs font-medium px-3 py-1.5 disabled:opacity-50 transition-colors"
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
        <div className="bg-warning-container border border-warning/30 p-3 rounded text-xs text-on-warning-container flex items-center justify-between">
          <span>Gmail compose scope is required to sync or send emails.</span>
          <a
            href={`${import.meta.env.VITE_API_BASE_URL ?? ''}/api/v1/auth/google/authorize-compose`}
            className="bg-primary hover:bg-primary-container text-on-primary font-medium px-3 py-1 rounded ml-2 text-xs"
          >
            Authorize Scope
          </a>
        </div>
      )}

      {draft ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-on-surface-variant bg-surface-container-low border border-outline-variant px-3 py-2 rounded">
            <span>
              Status:{' '}
              <strong className="text-primary uppercase tabular-mono tracking-wider">
                {draft.status}
              </strong>
            </span>
            <span>
              Recipient:{' '}
              <strong className="text-on-surface tabular-mono">
                {draft.recipient_email}
              </strong>
            </span>
          </div>

          <div className="space-y-2">
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant block mb-1">
                Subject Line
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setIsEditing(true);
                }}
                className="w-full bg-surface-container-low border border-outline-variant rounded text-xs p-2.5 text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest transition"
              />
            </div>

            {/* Rich-Text Formatting Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 bg-surface-container-low p-2 rounded-t border border-outline-variant border-b-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyFormat('**', '**')}
                  title="Bold"
                  className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('*', '*')}
                  title="Italic"
                  className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('\n- ')}
                  title="Bullet List"
                  className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('\n> ')}
                  title="Quote"
                  className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition"
                >
                  <Quote className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyFormat('`', '`')}
                  title="Code snippet"
                  className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition font-mono"
                >
                  <Code className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quick AI Suggestions Chips */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => insertQuickSnippet("Thank you for the update. I have confirmed receipt and reviewed the details.")}
                  className="text-[10px] bg-surface-container-lowest hover:bg-surface-container text-on-surface border border-outline-variant px-2 py-1 rounded transition"
                >
                  + Confirm Receipt
                </button>
                <button
                  type="button"
                  onClick={() => insertQuickSnippet("Could you please provide the estimated timeline for delivery?")}
                  className="text-[10px] bg-surface-container-lowest hover:bg-surface-container text-on-surface border border-outline-variant px-2 py-1 rounded transition"
                >
                  + Request Timeline
                </button>
                <button
                  type="button"
                  onClick={() => insertQuickSnippet("The proposed invoice items have been reviewed and approved for processing.")}
                  className="text-[10px] bg-success-container hover:opacity-90 text-on-success-container border border-success/25 px-2 py-1 rounded transition"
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
                className="w-full bg-surface-container-low border border-outline-variant rounded-b text-xs p-3 text-on-surface focus:outline-none focus:border-primary focus:bg-surface-container-lowest font-mono leading-relaxed"
                placeholder="Draft body content with AI copilot assistance..."
              />

              {/* Ghost-Text Autocomplete Floating Badge */}
              {ghostSuggestion && (
                <div className="mt-1.5 flex items-center justify-between bg-primary-soft/50 border border-outline-variant px-3 py-1.5 rounded text-xs text-on-surface">
                  <div className="flex items-center gap-2 truncate max-w-[80%]">
                    <span className="text-[10px] uppercase tabular-mono font-semibold text-on-primary-soft bg-primary-soft px-1.5 py-0.5 rounded">
                      Tab Auto
                    </span>
                    <span className="italic text-on-surface-variant truncate">
                      "{ghostSuggestion.trim()}"
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={acceptGhostSuggestion}
                    className="text-[11px] bg-primary-soft hover:bg-primary hover:text-on-primary text-on-primary-soft font-mono font-medium px-2 py-0.5 rounded transition shrink-0 ml-2 flex items-center gap-1"
                  >
                    <span>Tab · Accept</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {draft.rationale_and_provenance && draft.rationale_and_provenance.length > 0 && (
            <div className="bg-surface-container-low border border-outline-variant rounded p-3 space-y-1 text-xs">
              <span className="font-medium text-on-surface flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                AI Context Rationale &amp; Provenance:
              </span>
              <ul className="list-disc list-inside text-on-surface-variant space-y-0.5">
                {draft.rationale_and_provenance.map((item, idx) => (
                  <li key={idx}>
                    <strong className="text-on-surface">[{item.source_type}]</strong>{' '}
                    {item.description}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-3">
            <button
              onClick={onDiscardDraft}
              className="text-xs text-on-surface-variant hover:text-secondary border border-outline-variant hover:bg-secondary-soft px-3 py-1.5 rounded transition flex items-center gap-1.5"
            >
              <Trash2 className="w-3 h-3" />
              <span>Discard</span>
            </button>

            <div className="flex items-center gap-2">
              {isEditing && (
                <button
                  onClick={handleSave}
                  className="text-xs bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container px-3 py-1.5 rounded transition flex items-center gap-1.5"
                >
                  <Save className="w-3 h-3" />
                  <span>Save Edits</span>
                </button>
              )}

              <button
                onClick={onSyncGmail}
                disabled={requiresComposeConsent}
                className="text-xs bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container px-3 py-1.5 rounded transition font-medium disabled:opacity-50 flex items-center gap-1.5"
              >
                <Mail className="w-3 h-3 text-primary" />
                <span>Sync to Gmail</span>
              </button>

              <button
                onClick={onSendEmail}
                disabled={requiresComposeConsent}
                className="text-xs bg-primary hover:bg-primary-container text-on-primary font-medium px-4 py-1.5 rounded transition disabled:opacity-50 flex items-center gap-1.5"
              >
                <Send className="w-3 h-3" />
                <span>Approve &amp; Send</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-10 text-on-surface-variant text-xs space-y-1.5">
          <p>No AI reply draft generated yet.</p>
          <p>Click <strong className="text-primary">Regenerate</strong> to generate a context-aware response.</p>
        </div>
      )}
    </div>
  );
};
