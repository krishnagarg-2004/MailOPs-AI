import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUpDown,
  BarChart3,
  Bot,
  CalendarPlus,
  ChevronDown,
  Keyboard,
  Mail,
  Paperclip,
  Sparkles,
  X,
} from 'lucide-react';
import { EmailAnalysisCard } from '../components/EmailAnalysisCard';
import { WorkspaceOutletContext } from '../components/Layout';
import { ReplyDraftWidget } from '../components/ReplyDraftWidget';
import { useToast } from '../context/ToastContext';
import { EmailMessageSummary, EmailThreadSummary, api } from '../services/api';
import { AIAnalysisResult, ActionStatusEnum } from '../types/ai';
import { ReplyDraftResult, ToneEnum } from '../types/reply_draft';

type FilterTab = 'all' | 'blocker' | 'invoice' | 'sla';
type SortMode = 'recent' | 'messages' | 'priority';

const SORT_LABELS: Record<SortMode, string> = {
  recent: 'Sort: Recent',
  messages: 'Sort: Messages ↓',
  priority: 'Sort: Urgent First',
};

function classifyThread(t: EmailThreadSummary): {
  categories: ('blocker' | 'invoice' | 'sla')[];
  badge: string;
  badgeVariant: 'secondary' | 'primary' | 'warning' | 'success' | 'neutral';
  priorityScore: number;
} {
  const firstMsg = t.messages[0];
  const text = `${firstMsg?.subject || ''} ${t.snippet || ''}`.toLowerCase();
  const categories: ('blocker' | 'invoice' | 'sla')[] = [];

  const isUrgent =
    text.includes('urgent') ||
    text.includes('blocker') ||
    text.includes('failed') ||
    text.includes('escalat') ||
    text.includes('asap');
  const isInvoice =
    text.includes('invoice') ||
    text.includes('payment') ||
    text.includes('net 15') ||
    Boolean(firstMsg?.has_attachments);
  const isSla =
    text.includes('sla') ||
    text.includes('deadline') ||
    text.includes('due') ||
    text.includes('cutoff');

  if (isUrgent) categories.push('blocker');
  if (isInvoice) categories.push('invoice');
  if (isSla) categories.push('sla');

  if (isUrgent) {
    return { categories, badge: 'P1 Blocker', badgeVariant: 'secondary', priorityScore: 95 };
  }
  if (isSla) {
    return { categories, badge: 'SLA Risk', badgeVariant: 'warning', priorityScore: 85 };
  }
  if (isInvoice) {
    return { categories, badge: 'Doc / Invoice', badgeVariant: 'primary', priorityScore: 70 };
  }
  return { categories, badge: 'Active', badgeVariant: 'neutral', priorityScore: 40 };
}

const BADGE_CLASSES: Record<'secondary' | 'primary' | 'warning' | 'success' | 'neutral', string> = {
  secondary: 'bg-secondary-soft text-on-secondary-soft',
  primary: 'bg-primary-soft text-on-primary-soft',
  warning: 'bg-warning-container text-on-warning-container',
  success: 'bg-success-container text-on-success-container',
  neutral: 'bg-surface-container text-on-surface',
};

export const InboxDashboardView: React.FC = () => {
  const { toast, requestConfirmation } = useToast();
  const outletCtx = useOutletContext<WorkspaceOutletContext | undefined>();
  const globalSearchQuery = outletCtx?.globalSearchQuery ?? '';
  const quickFilter = outletCtx?.quickFilter ?? 'all';
  const setQuickFilter = outletCtx?.setQuickFilter;
  const syncNonce = outletCtx?.syncNonce ?? 0;
  const parentIsSyncing = outletCtx?.isSyncing ?? false;

  const [threads, setThreads] = useState<EmailThreadSummary[]>([]);
  const [selectedThread, setSelectedThread] = useState<EmailThreadSummary | null>(null);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<EmailMessageSummary | null>(null);
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const [draft, setDraft] = useState<ReplyDraftResult | null>(null);

  const [isLoadingThreads, setIsLoadingThreads] = useState<boolean>(true);
  const [isLoadingOlder, setIsLoadingOlder] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncProgressMsg, setSyncProgressMsg] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isDrafting, setIsDrafting] = useState<boolean>(false);
  const [requiresComposeConsent, setRequiresComposeConsent] = useState<boolean>(false);
  const [threadLimit, setThreadLimit] = useState<number>(100);

  const threadLimitRef = useRef<number>(threadLimit);
  threadLimitRef.current = threadLimit;

  const selectedThreadIdRef = useRef<string | null>(null);
  const selectedMessageIdRef = useRef<string | null>(null);
  const draftRef = useRef<ReplyDraftResult | null>(null);
  const prevParentSyncingRef = useRef<boolean>(parentIsSyncing);

  useEffect(() => {
    if (prevParentSyncingRef.current && !parentIsSyncing) {
      setIsSyncing(false);
      setSyncProgressMsg(null);
    }
    prevParentSyncingRef.current = parentIsSyncing;
  }, [parentIsSyncing]);

  useEffect(() => {
    if (syncNonce > 0) {
      setIsSyncing(false);
      setSyncProgressMsg(null);
      fetchThreads(threadLimitRef.current);
    }
  }, [syncNonce]);

  useEffect(() => {
    threadLimitRef.current = threadLimit;
  }, [threadLimit]);

  useEffect(() => {
    selectedThreadIdRef.current = selectedThreadId;
  }, [selectedThreadId]);

  useEffect(() => {
    selectedMessageIdRef.current = selectedMessage?.id ?? null;
  }, [selectedMessage]);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  // Table & Drawer states
  const [filterMode, setFilterMode] = useState<FilterTab>(quickFilter);
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [resolvedThreadIds, setResolvedThreadIds] = useState<Set<string>>(new Set());
  const [escalatedThreadIds, setEscalatedThreadIds] = useState<Set<string>>(new Set());
  const [isBulkUpdating, setIsBulkUpdating] = useState<boolean>(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [activeDrawerTab, setActiveDrawerTab] = useState<'INTELLIGENCE' | 'COPILOT'>('INTELLIGENCE');
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [showCalPopover, setShowCalPopover] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [digestSummary, setDigestSummary] = useState<any>(null);
  const [showDigestModal, setShowDigestModal] = useState<boolean>(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState<boolean>(false);

  useEffect(() => {
    setFilterMode(quickFilter);
  }, [quickFilter]);

  const fetchThreads = async (customLimit?: number) => {
    try {
      setIsLoadingThreads(true);
      const limit = customLimit ?? threadLimitRef.current;
      const data = await api.getGmailThreads({ limit });
      setThreads(data);

      const targetThreadId = selectedThreadIdRef.current || selectedThreadId || selectedThread?.id;
      const targetMsgId = selectedMessageIdRef.current || selectedMessage?.id;

      if (targetThreadId) {
        const existingThread = data.find((t) => t.id === targetThreadId);
        if (existingThread) {
          setSelectedThread(existingThread);
          setSelectedThreadId(existingThread.id);
          selectedThreadIdRef.current = existingThread.id;
          if (targetMsgId) {
            const existingMsg = existingThread.messages.find((m) => m.id === targetMsgId);
            if (existingMsg) {
              setSelectedMessage(existingMsg);
              selectedMessageIdRef.current = existingMsg.id;
              return;
            }
          }
          if (existingThread.messages.length > 0) {
            handleSelectMessage(existingThread.messages[0], true);
          }
          return;
        }
      }
    } catch {
      // Ignore background errors
    } finally {
      setIsLoadingThreads(false);
    }
  };

  useEffect(() => {
    if (syncNonce > 0) {
      fetchThreads(threadLimitRef.current);
    }
  }, [syncNonce]);

  const handleSelectMessage = async (msg: EmailMessageSummary, retainExistingDraft = false) => {
    setSelectedMessage(msg);
    selectedMessageIdRef.current = msg.id;

    if (!retainExistingDraft) {
      setDraft(null);
      draftRef.current = null;
    }

    try {
      const existingAnalysis = await api.getMessageAnalysis(msg.id);
      setAnalysis(existingAnalysis);
    } catch {
      setAnalysis(null);
    }

    try {
      const drafts = await api.getReplyDraftsForMessage(msg.id);
      if (drafts && drafts.length > 0) {
        setDraft(drafts[0]);
        draftRef.current = drafts[0];
      } else if (!retainExistingDraft) {
        setDraft(null);
        draftRef.current = null;
      }
    } catch {
      if (!retainExistingDraft) {
        setDraft(null);
        draftRef.current = null;
      }
    }
  };

  const openThreadDrawer = (t: EmailThreadSummary) => {
    setSelectedThread(t);
    setSelectedThreadId(t.id);
    selectedThreadIdRef.current = t.id;
    setIsDrawerOpen(true);
    setShowHistory(false);
    setShowCalPopover(false);
    if (t.messages.length > 0) {
      handleSelectMessage(t.messages[0]);
    }
  };

  const handleLoadOlderEmails = async () => {
    try {
      setIsLoadingOlder(true);
      const res = await api.syncOlderEmails(50);
      toast.info(res.message || 'Fetching older emails from archive...');
      setThreadLimit((prev) => {
        const updated = prev + 50;
        threadLimitRef.current = updated;
        return updated;
      });
      setTimeout(() => fetchThreads(threadLimitRef.current), 1500);
    } catch (err: any) {
      toast.error(`Older emails sync error: ${err.message}`);
    } finally {
      setIsLoadingOlder(false);
    }
  };

  useEffect(() => {
    fetchThreads(100);

    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource(`${import.meta.env.VITE_API_BASE_URL ?? ''}/api/v1/events/stream`, {
        withCredentials: true,
      });

      eventSource.addEventListener('sync_started', () => {
        setIsSyncing(true);
        setSyncProgressMsg('Synchronizing inbox...');
      });

      eventSource.addEventListener('sync_progress', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          setSyncProgressMsg(`Ingesting email ${data.processed}/${data.limit}...`);
        } catch {}
      });

      eventSource.addEventListener('sync_completed', (e: MessageEvent) => {
        setIsSyncing(false);
        setSyncProgressMsg(null);
        try {
          const data = JSON.parse(e.data);
          if (data?.up_to_date || data?.synced_count === 0) {
            toast.info('Mailbox is already up to date.');
            return;
          }
        } catch {}
        fetchThreads(threadLimitRef.current);
      });
    } catch {}

    const interval = setInterval(() => fetchThreads(threadLimitRef.current), 60000);

    return () => {
      clearInterval(interval);
      if (eventSource) eventSource.close();
    };
  }, []);

  const handleTriggerAnalysis = async (force: boolean = false) => {
    if (!selectedMessage) return;
    try {
      setIsAnalyzing(true);
      const result = await api.analyzeMessage(selectedMessage.id, force);
      setAnalysis(result);
      toast.success('AI intelligence extraction completed!');
    } catch (err: any) {
      toast.error(`AI Extraction Error: ${err.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateReply = async (tone: ToneEnum) => {
    if (!selectedMessage) return;
    try {
      setIsDrafting(true);
      const res = await api.generateReplyDraft(selectedMessage.id, tone);
      setDraft(res);
      draftRef.current = res;
      setActiveDrawerTab('COPILOT');
      setIsDrawerOpen(true);
      toast.success('AI reply drafted successfully!');
    } catch (err: any) {
      if (err.message?.includes('compose scope') || err.message?.includes('consent')) {
        setRequiresComposeConsent(true);
      }
      toast.error(`Drafting error: ${err.message}`);
    } finally {
      setIsDrafting(false);
    }
  };

  const handleSaveDraftEdits = async (subj: string, body: string, t: ToneEnum) => {
    if (!draft) return;
    try {
      const updated = await api.updateReplyDraft(draft.id, {
        subject: subj,
        body_text: body,
        tone: t,
      });
      setDraft(updated);
      draftRef.current = updated;
      toast.success('Draft edits saved successfully.');
    } catch (err: any) {
      toast.error(`Save Error: ${err.message}`);
    }
  };

  const handleActionStatusChange = async (actionId: string, newStatus: ActionStatusEnum) => {
    try {
      await api.updateActionStatus(actionId, newStatus);
      if (analysis) {
        setAnalysis({
          ...analysis,
          extracted_items: analysis.extracted_items.map((i) =>
            i.id === actionId ? { ...i, status: newStatus } : i
          ),
        });
      }
      toast.success(`Action updated to ${newStatus}`);
    } catch (err: any) {
      toast.error(`Status update error: ${err.message}`);
    }
  };

  const handleSyncGmailDraft = async () => {
    if (!draft) return;
    try {
      const updated = await api.syncGmailDraft(draft.id);
      setDraft(updated);
      draftRef.current = updated;
      setRequiresComposeConsent(false);
      toast.success('Synced to Gmail drafts folder!');
    } catch (err: any) {
      if (
        err?.status === 403 ||
        err?.message?.toLowerCase().includes('compose') ||
        err?.message?.toLowerCase().includes('consent')
      ) {
        setRequiresComposeConsent(true);
      }
      toast.error(`Gmail Sync Error: ${err.message}`);
    }
  };

  const executeSendReplyEmail = async () => {
    if (!draft) return;
    try {
      await api.sendReplyEmail(draft.id);
      toast.success('Email sent successfully via Gmail!');
      setRequiresComposeConsent(false);
      setDraft(null);
      draftRef.current = null;
    } catch (err: any) {
      if (
        err?.status === 403 ||
        err?.message?.toLowerCase().includes('compose') ||
        err?.message?.toLowerCase().includes('consent')
      ) {
        setRequiresComposeConsent(true);
      }
      toast.error(`Send Error: ${err.message}`);
    }
  };

  const handleSendReplyEmail = () => {
    if (!draft) return;
    requestConfirmation({
      title: 'Confirm Send Email',
      message: 'Are you sure you want to approve and send this email via Gmail?',
      confirmLabel: 'Send Email',
      isDanger: true,
      onConfirm: executeSendReplyEmail,
    });
  };

  const handleDiscardDraft = async () => {
    if (!draft) return;
    try {
      await api.discardReplyDraft(draft.id);
      setDraft(null);
      draftRef.current = null;
      toast.info('Draft discarded.');
    } catch (err: any) {
      toast.error(`Discard Error: ${err.message}`);
    }
  };

  const handleOpenDigest = async () => {
    try {
      setIsExporting(true);
      const summary = await api.getExecutiveDigest();
      setDigestSummary(summary);
      setShowDigestModal(true);
    } catch (err: any) {
      toast.error(`Executive Digest Error: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadExport = async (format: 'csv' | 'markdown' | 'json') => {
    try {
      await api.downloadDigestExport(format);
      toast.success(`Executive digest ${format.toUpperCase()} downloaded successfully!`);
    } catch (err: any) {
      toast.error(`Export failed: ${err.message}`);
    }
  };

  const handleScheduleSlot = async (slot: string) => {
    setShowCalPopover(false);
    const firstAction = analysis?.extracted_items?.[0];
    if (firstAction) {
      try {
        const res = await api.scheduleActionItem(firstAction.id, `[MailOps] ${firstAction.description} (${slot})`);
        toast.success(`Scheduled on Google Calendar (${slot})`);
        if (res?.calendar_url) {
          window.open(res.calendar_url, '_blank', 'noopener,noreferrer');
        }
        return;
      } catch (err: any) {
        toast.error(`Calendar sync error: ${err.message}`);
        return;
      }
    }
    toast.info(`Run Analyze (a) first to schedule an extracted action for ${slot}.`);
  };

  const handleBulkResolve = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0 || isBulkUpdating) return;
    setIsBulkUpdating(true);
    let updatedActions = 0;
    try {
      for (const tid of ids) {
        const thread = threads.find((t) => t.id === tid);
        const msgId = thread?.messages?.[0]?.id;
        if (!msgId) continue;
        try {
          const existing = await api.getMessageAnalysis(msgId);
          for (const item of existing.extracted_items || []) {
            if (item.status !== 'COMPLETED') {
              await api.updateActionStatus(item.id, 'COMPLETED');
              updatedActions += 1;
            }
          }
          if (selectedMessage?.id === msgId) {
            setAnalysis({
              ...existing,
              extracted_items: (existing.extracted_items || []).map((i) => ({ ...i, status: 'COMPLETED' })),
            });
          }
        } catch {
          // Thread may not have AI analysis yet
        }
      }
      setResolvedThreadIds((prev) => new Set([...prev, ...ids]));
      setSelectedIds(new Set());
      toast.success(
        updatedActions > 0
          ? `Resolved ${ids.length} thread(s) and completed ${updatedActions} action item(s).`
          : `Marked ${ids.length} thread(s) resolved.`
      );
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handleBulkEscalate = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0 || isBulkUpdating) return;
    setIsBulkUpdating(true);
    try {
      for (const tid of ids) {
        const thread = threads.find((t) => t.id === tid);
        const msgId = thread?.messages?.[0]?.id;
        if (!msgId) continue;
        try {
          await api.analyzeMessage(msgId, false);
        } catch {
          // Continue escalating remaining threads
        }
      }
      setEscalatedThreadIds((prev) => new Set([...prev, ...ids]));
      setSelectedIds(new Set());
      toast.warning(`Escalated ${ids.length} thread(s) to P1 and synced AI triage.`);
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const enrichedThreads = useMemo(() => {
    return threads.map((t) => {
      const base = classifyThread(t);
      if (resolvedThreadIds.has(t.id)) {
        return {
          thread: t,
          meta: { ...base, badge: 'Resolved', badgeVariant: 'success' as const, priorityScore: 10 },
        };
      }
      if (escalatedThreadIds.has(t.id)) {
        return {
          thread: t,
          meta: {
            ...base,
            categories: Array.from(new Set([...base.categories, 'blocker' as const])),
            badge: 'P1 Escalated',
            badgeVariant: 'secondary' as const,
            priorityScore: 100,
          },
        };
      }
      return { thread: t, meta: base };
    });
  }, [threads, resolvedThreadIds, escalatedThreadIds]);

  const rows = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    return enrichedThreads
      .filter(({ thread: t, meta }) => {
        const firstMsg = t.messages[0];
        const matchSearch =
          !q ||
          t.snippet?.toLowerCase().includes(q) ||
          firstMsg?.subject?.toLowerCase().includes(q) ||
          firstMsg?.sender?.toLowerCase().includes(q);
        if (!matchSearch) return false;
        if (filterMode === 'all') return true;
        return meta.categories.includes(filterMode);
      })
      .sort((a, b) => {
        if (sortMode === 'priority') return b.meta.priorityScore - a.meta.priorityScore;
        if (sortMode === 'messages') return b.thread.messages.length - a.thread.messages.length;
        return 0;
      });
  }, [enrichedThreads, globalSearchQuery, filterMode, sortMode]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShowShortcutsModal((prev) => !prev);
      } else if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (rows.length === 0) return;
        const idx = rows.findIndex((r) => r.thread.id === selectedThread?.id);
        const next = rows[(idx + 1) % rows.length].thread;
        openThreadDrawer(next);
      } else if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (rows.length === 0) return;
        const idx = rows.findIndex((r) => r.thread.id === selectedThread?.id);
        const prev = rows[(idx - 1 + rows.length) % rows.length].thread;
        openThreadDrawer(prev);
      } else if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleTriggerAnalysis();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setActiveDrawerTab('COPILOT');
        setIsDrawerOpen(true);
      } else if (e.key.toLowerCase() === 'x') {
        e.preventDefault();
        setIsDrawerOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsDrawerOpen(false);
      }
    };

    const handleCustomOpenShortcuts = () => setShowShortcutsModal(true);

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener('open-keyboard-shortcuts', handleCustomOpenShortcuts);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('open-keyboard-shortcuts', handleCustomOpenShortcuts);
    };
  }, [rows, selectedThread, isDrawerOpen]);

  const cycleSort = () => {
    setSortMode((prev) => (prev === 'recent' ? 'priority' : prev === 'priority' ? 'messages' : 'recent'));
  };

  const toggleAll = (checked: boolean) => {
    setSelectedIds(checked ? new Set(rows.map((r) => r.thread.id)) : new Set());
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const blockerCount = enrichedThreads.filter((x) => x.meta.categories.includes('blocker')).length;
  const invoiceCount = enrichedThreads.filter((x) => x.meta.categories.includes('invoice')).length;
  const slaCount = enrichedThreads.filter((x) => x.meta.categories.includes('sla')).length;

  const senderRaw = selectedMessage?.sender || 'Unknown';
  const senderName = senderRaw.split('<')[0]?.trim() || senderRaw;
  const senderEmail = senderRaw.match(/<([^>]+)>/)?.[1] || senderRaw;
  const senderInitials = senderName
    .split(/\s+/)
    .map((p) => p.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');
  const earlierMessages = selectedThread ? selectedThread.messages.slice(1) : [];

  return (
    <div className="flex-1 p-6 flex flex-col gap-5 min-w-0 font-body">
      {/* 3-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="rounded-lg bg-surface-container-lowest border border-outline-variant px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-on-surface-variant">Active Threads</p>
            <p className="font-headline text-2xl font-bold text-on-surface tabular-nums mt-1">
              {threads.length}
            </p>
          </div>
          <span className="font-mono text-[11px] rounded-full bg-primary-soft text-on-primary-soft px-2.5 py-1">
            {isSyncing ? 'Syncing' : 'Synced'}
          </span>
        </div>

        <div className="rounded-lg bg-surface-container-lowest border border-outline-variant px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-on-surface-variant">Docs &amp; Invoices</p>
            <p className="font-headline text-2xl font-bold text-on-surface tabular-nums mt-1">
              {invoiceCount}
            </p>
          </div>
          <span className="font-mono text-[11px] rounded-full bg-success-container text-on-success-container px-2.5 py-1">
            OCR Ready
          </span>
        </div>

        <div className="rounded-lg bg-surface-container-lowest border border-outline-variant px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-on-surface-variant">P1 Blockers &amp; SLA Risks</p>
            <p className="font-headline text-2xl font-bold text-secondary tabular-nums mt-1">
              {blockerCount + slaCount}
            </p>
          </div>
          <span className="font-mono text-[11px] rounded-full bg-secondary-soft text-on-secondary-soft px-2.5 py-1">
            Action Needed
          </span>
        </div>
      </div>

      {/* Full-Height Table Card with Independent Vertical Scrollbar */}
      <div className="flex-1 min-h-0 rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col overflow-hidden">
        {/* Filter + Bulk Actions + Sort Toolbar */}
        <div className="shrink-0 px-5 py-3 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `All (${threads.length})`],
                ['blocker', `Blockers (${blockerCount})`],
                ['invoice', `Invoices (${invoiceCount})`],
                ['sla', `SLA Risk (${slaCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setFilterMode(key);
                  setQuickFilter?.(key);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  filterMode === key
                    ? 'bg-primary-soft text-on-primary-soft'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.size > 0 && (
              <div className="flex items-center gap-2 mr-1">
                <span className="font-mono text-[11px] text-primary tabular-nums">
                  {selectedIds.size} selected
                </span>
                <button
                  type="button"
                  disabled={isBulkUpdating}
                  onClick={handleBulkResolve}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-2.5 py-1 text-xs font-medium text-on-surface hover:bg-surface-container disabled:opacity-50"
                >
                  {isBulkUpdating ? 'Updating...' : 'Mark Resolved'}
                </button>
                <button
                  type="button"
                  disabled={isBulkUpdating}
                  onClick={handleBulkEscalate}
                  className="rounded-lg bg-secondary-soft px-2.5 py-1 text-xs font-medium text-on-secondary-soft disabled:opacity-50"
                >
                  Escalate P1
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenDigest}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container-low border border-outline-variant px-2.5 py-1 text-xs font-medium text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5 text-primary" />
              <span>Digest</span>
            </button>

            <button
              type="button"
              onClick={() => setShowShortcutsModal(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-surface-container-low border border-outline-variant px-2 py-1 text-xs text-on-surface-variant hover:text-on-surface transition-colors"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={cycleSort}
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container-low border border-outline-variant px-2.5 py-1 text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span className="font-mono text-[11px]">{SORT_LABELS[sortMode]}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Table Container */}
        <div className="thread-scroll flex-1 min-h-0 max-h-[calc(100vh-280px)] overflow-y-scroll overflow-x-auto">
          {isLoadingThreads || isSyncing || parentIsSyncing ? (
            <div className="text-xs text-on-surface-variant py-16 text-center space-y-2">
              <span className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin inline-block"></span>
              <p className="font-medium text-on-surface">
                {syncProgressMsg || (isSyncing || parentIsSyncing ? 'Syncing Gmail... Waiting for all emails to finish' : 'Loading mailbox threads...')}
              </p>
            </div>
          ) : rows.length === 0 ? (
            <div className="text-xs text-on-surface-variant py-16 text-center space-y-3">
              <Mail className="w-6 h-6 text-primary mx-auto" />
              <p>No matching email threads.</p>
              <button
                type="button"
                onClick={() => {
                  const syncBtn = document.querySelector<HTMLButtonElement>('[data-sync-button]');
                  syncBtn?.click();
                }}
                className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-medium text-on-primary hover:bg-primary-container"
              >
                Sync Gmail Inbox
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="w-10 px-5 py-2.5">
                    <input
                      type="checkbox"
                      checked={rows.length > 0 && selectedIds.size === rows.length}
                      onChange={(e) => toggleAll(e.target.checked)}
                      aria-label="Select all threads"
                      className="rounded border-outline-variant text-primary"
                    />
                  </th>
                  <th className="px-3 py-2.5 text-xs font-medium text-on-surface-variant">Contact &amp; Account</th>
                  <th className="px-3 py-2.5 text-xs font-medium text-on-surface-variant">Thread &amp; Summary</th>
                  <th className="px-3 py-2.5 text-xs font-medium text-on-surface-variant">Messages</th>
                  <th className="px-3 py-2.5 text-xs font-medium text-on-surface-variant">Status / SLA</th>
                  <th className="px-5 py-2.5 text-xs font-medium text-on-surface-variant text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {rows.map(({ thread: t, meta }) => {
                  const firstMsg = t.messages[0];
                  const raw = firstMsg?.sender || 'Unknown';
                  const name = raw.split('<')[0]?.trim() || raw;
                  const domain = raw.match(/@([^>\s]+)/)?.[1] || 'gmail.com';
                  const ini = name
                    .split(/\s+/)
                    .map((p) => p.charAt(0).toUpperCase())
                    .slice(0, 2)
                    .join('');

                  return (
                    <tr
                      key={t.id}
                      onClick={() => openThreadDrawer(t)}
                      className={`cursor-pointer transition-colors ${
                        selectedThread?.id === t.id && isDrawerOpen
                          ? 'bg-surface-container-low'
                          : 'hover:bg-surface-container-low'
                      }`}
                    >
                      <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(t.id)}
                          onChange={() => toggleRow(t.id)}
                          aria-label={`Select ${name}`}
                          className="rounded border-outline-variant text-primary"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary-soft text-on-primary-soft text-[11px] font-semibold shrink-0">
                            {ini}
                          </span>
                          <div className="min-w-0 max-w-[170px]">
                            <p className="text-xs font-semibold text-on-surface truncate">{name}</p>
                            <p className="font-mono text-[11px] text-on-surface-variant truncate">{domain}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 max-w-md">
                        <p className="text-xs font-semibold text-on-surface truncate">
                          {firstMsg?.subject || 'No Subject'}
                        </p>
                        <p className="text-xs text-on-surface-variant truncate">{t.snippet}</p>
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-on-surface tabular-nums whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{t.messages.length}</span>
                          {firstMsg?.has_attachments && <Paperclip className="w-3 h-3 text-primary" />}
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`font-mono text-[11px] rounded px-2 py-0.5 tabular-nums ${BADGE_CLASSES[meta.badgeVariant]}`}
                        >
                          {meta.badge}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <button type="button" className="text-xs font-medium text-primary hover:underline">
                          Inspect →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Load Older Bar */}
        {rows.length > 0 && (
          <div className="shrink-0 px-5 py-2.5 border-t border-outline-variant bg-surface-container-low flex items-center justify-between">
            <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
              Showing {rows.length} of {threads.length} synced threads
            </span>
            <button
              type="button"
              onClick={handleLoadOlderEmails}
              disabled={isSyncing || isLoadingOlder}
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-1 text-xs font-medium text-on-surface hover:bg-surface-container disabled:opacity-50"
            >
              <ArrowDown className="w-3 h-3 text-primary" />
              <span>{isLoadingOlder ? 'Loading Older...' : 'Load Older (+50)'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Slide-Over Detail Drawer */}
      {isDrawerOpen && selectedThread && selectedMessage && (
        <aside
          aria-label="Thread inspector and reply drawer"
          className="fixed inset-y-0 right-0 z-40 w-full sm:w-[480px] border-l border-outline-variant bg-surface-container-lowest shadow-2xl flex flex-col justify-between"
        >
          <div className="p-5 flex flex-col gap-4 overflow-y-auto flex-1">
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-outline-variant">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary-soft text-on-primary-soft text-xs font-semibold shrink-0">
                  {senderInitials}
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-on-surface truncate">{senderName}</h2>
                  <p className="font-mono text-[11px] text-on-surface-variant truncate">{senderEmail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Close inspector"
                className="rounded p-1 text-on-surface-variant hover:bg-surface-container-low shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Subject & Message Body */}
            <div>
              <h3 className="font-headline text-base font-bold text-on-surface">
                {selectedMessage.subject || 'No Subject'}
              </h3>
              <div className="mt-2 rounded-lg border border-outline-variant bg-surface-container-low p-3 text-xs text-on-surface leading-relaxed whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                {selectedMessage.body_plain || selectedMessage.snippet || selectedThread?.snippet || 'No body text.'}
              </div>
            </div>

            {/* Collapsible Earlier Thread History */}
            {earlierMessages.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowHistory((s) => !s)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline self-start"
                >
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showHistory ? 'rotate-180' : ''}`} />
                  {earlierMessages.length} earlier message{earlierMessages.length > 1 ? 's' : ''}
                </button>
                {showHistory && (
                  <div className="rounded-lg border border-outline-variant bg-surface-container-low p-3 flex flex-col gap-2 max-h-44 overflow-y-auto">
                    {earlierMessages.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => handleSelectMessage(m)}
                        className="text-xs text-on-surface-variant cursor-pointer hover:text-on-surface border-b border-outline-variant last:border-b-0 pb-1.5 last:pb-0"
                      >
                        <span className="font-mono text-[11px] text-on-surface font-medium">
                          {(m.sender || 'Unknown').split('<')[0]?.trim()}:
                        </span>{' '}
                        {m.body_plain?.slice(0, 140) || m.subject}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Attachments */}
            {selectedMessage.attachments && selectedMessage.attachments.length > 0 && (
              <div className="rounded-lg border border-outline-variant bg-surface-container-low p-3 flex flex-col gap-2">
                <span className="text-[10px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  Attachments ({selectedMessage.attachments.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedMessage.attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center gap-1.5 bg-surface-container-lowest border border-outline-variant px-2 py-1 rounded text-xs text-on-surface"
                    >
                      <Paperclip className="w-3 h-3 text-primary" />
                      <span className="font-mono text-[11px]">{att.filename}</span>
                      <span className="font-mono text-[10px] text-on-surface-variant">
                        ({Math.round(att.size_bytes / 1024)} KB)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Drawer Tabs: Intelligence vs Copilot */}
            <div className="flex items-center gap-1 rounded-lg bg-surface-container-low p-0.5 border border-outline-variant">
              <button
                type="button"
                onClick={() => setActiveDrawerTab('INTELLIGENCE')}
                className={`flex-1 rounded px-3 py-1.5 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                  activeDrawerTab === 'INTELLIGENCE'
                    ? 'bg-surface-container-lowest text-primary font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Intelligence</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveDrawerTab('COPILOT')}
                className={`flex-1 rounded px-3 py-1.5 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                  activeDrawerTab === 'COPILOT'
                    ? 'bg-surface-container-lowest text-primary font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>AI Draft Reply</span>
              </button>
            </div>

            {activeDrawerTab === 'INTELLIGENCE' ? (
              analysis ? (
                <EmailAnalysisCard
                  analysis={analysis}
                  onActionStatusChange={handleActionStatusChange}
                  onReanalyze={() => handleTriggerAnalysis(true)}
                  isReanalyzing={isAnalyzing}
                />
              ) : (
                <div className="rounded-lg border border-outline-variant bg-surface-container-low p-6 text-center space-y-3 text-xs text-on-surface-variant">
                  <p>No AI intelligence extraction generated for this message yet.</p>
                  <button
                    type="button"
                    onClick={() => handleTriggerAnalysis(false)}
                    disabled={isAnalyzing}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-medium text-on-primary hover:bg-primary-container disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isAnalyzing ? 'Extracting...' : 'Analyze with Gemini (a)'}</span>
                  </button>
                </div>
              )
            ) : (
              <ReplyDraftWidget
                draft={draft}
                onGenerateDraft={handleGenerateReply}
                onSaveEdits={handleSaveDraftEdits}
                onSyncGmail={handleSyncGmailDraft}
                onSendEmail={handleSendReplyEmail}
                onDiscardDraft={handleDiscardDraft}
                isLoading={isDrafting}
                requiresComposeConsent={requiresComposeConsent}
              />
            )}
          </div>

          {/* Drawer Footer Actions + Calendar Popover */}
          <div className="relative p-4 border-t border-outline-variant bg-surface-container-low flex items-center justify-between gap-2">
            {showCalPopover && (
              <div className="absolute bottom-16 right-4 z-50 w-56 rounded-lg border border-outline-variant bg-surface-container-lowest shadow-lg p-2 flex flex-col gap-1">
                <p className="font-mono text-[11px] text-on-surface-variant px-2 py-1">Pick a Google Calendar slot</p>
                {['Today 15:00 CET (15m)', 'Tomorrow 10:00 CET (30m)'].map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => handleScheduleSlot(slot)}
                    className="rounded px-2.5 py-1.5 text-left text-xs text-on-surface hover:bg-primary-soft hover:text-on-primary-soft"
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => handleTriggerAnalysis(false)}
              disabled={isAnalyzing}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-on-primary hover:bg-primary-container disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAnalyzing ? 'Analyzing...' : 'Analyze (a)'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCalPopover((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-primary" />
              <span>Schedule Sync</span>
            </button>
          </div>
        </aside>
      )}

      {/* Keyboard Shortcuts Modal */}
      {showShortcutsModal && (
        <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg max-w-md w-full p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-outline-variant pb-2.5">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-primary" />
                <h3 className="font-headline text-sm font-semibold text-on-surface">Keyboard Navigation Shortcuts</h3>
              </div>
              <button
                onClick={() => setShowShortcutsModal(false)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              {[
                ['Navigate down threads', 'j'],
                ['Navigate up threads', 'k'],
                ['Run Gemini AI analysis', 'a'],
                ['Focus AI Copilot Reply', 'r'],
                ['Toggle slide-over drawer', 'x'],
                ['Open Command Palette', '⌘K'],
                ['Accept ghost autocomplete', 'Tab'],
                ['Show keyboard shortcuts', '?'],
              ].map(([label, keyLabel]) => (
                <div key={keyLabel} className="flex items-center justify-between p-2 rounded bg-surface-container-low border border-outline-variant">
                  <span className="text-on-surface">{label}</span>
                  <kbd className="bg-surface-container-lowest text-primary tabular-mono px-2 py-0.5 rounded border border-outline-variant">{keyLabel}</kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Executive Digest Modal */}
      {showDigestModal && digestSummary && (
        <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl overflow-hidden">
            <div className="p-4 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
              <div>
                <h3 className="font-headline text-sm font-bold text-on-surface flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  <span>Executive Intelligence Digest</span>
                  <span className="text-[10px] bg-primary-soft text-on-primary-soft px-2 py-0.5 rounded tabular-mono font-medium">
                    REPORT
                  </span>
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Aggregated cross-mailbox KPIs, action item tracking, and strategic risk registry.
                </p>
              </div>
              <button
                onClick={() => setShowDigestModal(false)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 text-xs text-on-surface">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-surface-container-low p-3 rounded border border-outline-variant">
                  <span className="text-[10px] text-on-surface-variant uppercase font-medium">Emails</span>
                  <p className="text-base font-semibold text-on-surface mt-0.5 tabular-mono">{digestSummary.total_emails_analyzed}</p>
                </div>
                <div className="bg-surface-container-low p-3 rounded border border-outline-variant">
                  <span className="text-[10px] text-on-surface-variant uppercase font-medium">Pending Actions</span>
                  <p className="text-base font-semibold text-primary mt-0.5 tabular-mono">{digestSummary.pending_actions}</p>
                </div>
                <div className="bg-surface-container-low p-3 rounded border border-outline-variant">
                  <span className="text-[10px] text-on-surface-variant uppercase font-medium">High Risks</span>
                  <p className="text-base font-semibold text-secondary mt-0.5 tabular-mono">{digestSummary.high_severity_risks}</p>
                </div>
                <div className="bg-surface-container-low p-3 rounded border border-outline-variant">
                  <span className="text-[10px] text-on-surface-variant uppercase font-medium">Financial Total</span>
                  <p className="text-base font-semibold text-success mt-0.5 tabular-mono">
                    ${digestSummary.total_financial_value.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">Priority Action Items</h4>
                {digestSummary.top_actions?.length > 0 ? (
                  <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                    {digestSummary.top_actions.map((act: any) => (
                      <div key={act.id} className="p-2 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between">
                        <div className="truncate max-w-[70%]">
                          <span className="font-medium text-on-surface block truncate">{act.description}</span>
                          <span className="text-[10px] text-on-surface-variant tabular-mono">
                            {act.assignee ? `Assigned to: ${act.assignee}` : 'Unassigned'}
                            {act.due_date ? ` • Due: ${act.due_date.split('T')[0]}` : ''}
                          </span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded tabular-mono font-medium bg-surface-container-lowest text-on-surface border border-outline-variant">
                          {act.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-on-surface-variant italic">No pending action items.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <h4 className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">Active Business Risks</h4>
                {digestSummary.active_risks?.length > 0 ? (
                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {digestSummary.active_risks.map((risk: any) => (
                      <div key={risk.id} className="p-2 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between">
                        <span className="font-medium text-on-surface truncate max-w-[75%]">{risk.description}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded tabular-mono font-medium bg-secondary-soft text-on-secondary-soft">
                          {risk.severity_or_priority}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-on-surface-variant italic">No active business risks recorded.</p>
                )}
              </div>
            </div>

            <div className="p-3 border-t border-outline-variant bg-surface-container-low flex items-center justify-between">
              <span className="text-xs text-on-surface-variant">Download formatted export:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownloadExport('csv')}
                  className="text-xs bg-surface-container-lowest hover:bg-surface-container text-on-surface px-3 py-1.5 rounded border border-outline-variant transition font-medium"
                >
                  CSV
                </button>
                <button
                  onClick={() => handleDownloadExport('markdown')}
                  className="text-xs bg-primary hover:bg-primary-container text-on-primary font-medium px-3.5 py-1.5 rounded transition"
                >
                  Markdown
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
