import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, ArrowDown, AlertCircle, Mail } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

interface SyncState {
  sync_status: string;
  last_synced_at: string | null;
  synced_message_count: number;
  error_message: string | null;
}

interface GmailStatus {
  connected: boolean;
  email: string | null;
  sync_state: SyncState | null;
}

export const GmailSyncWidget: React.FC = () => {
  const { toast } = useToast();
  const [statusData, setStatusData] = useState<GmailStatus | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState<boolean>(false);
  const [liveEventMessage, setLiveEventMessage] = useState<string | null>(null);
  const syncAbortControllerRef = useRef<AbortController | null>(null);

  const fetchStatus = async () => {
    try {
      const resp = await fetch(`${API_BASE_URL}/api/v1/gmail/status`, {
        credentials: 'include',
      });

      if (resp.ok) {
        const data: GmailStatus = await resp.json();
        setStatusData(data);

        if (data.sync_state?.sync_status === 'SYNCING') {
          setIsSyncing(true);
        } else {
          setIsSyncing(false);
        }
      }
    } catch {
      // Ignore background errors
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();

    // Connect to live Server-Sent Events (SSE) stream
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource(`${API_BASE_URL}/api/v1/events/stream`, {
        withCredentials: true,
      });

      eventSource.addEventListener('sync_started', () => {
        setIsSyncing(true);
        setLiveEventMessage('Sync started...');
      });

      eventSource.addEventListener('sync_progress', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          setLiveEventMessage(`Syncing email ${data.processed}/${data.limit}...`);
        } catch {
          // ignore parse errors
        }
      });

      eventSource.addEventListener('sync_completed', (e: MessageEvent) => {
        setIsSyncing(false);
        let msg = 'Sync completed successfully.';
        try {
          const data = JSON.parse(e.data);
          if (data?.up_to_date || data?.synced_count === 0) {
            msg = 'Mailbox is already up to date.';
          } else if (typeof data?.synced_count === 'number') {
            msg = `Synced ${data.synced_count} new email(s).`;
          }
        } catch {
          // keep default message
        }
        setLiveEventMessage(msg);
        fetchStatus();
        setTimeout(() => setLiveEventMessage(null), 4000);
      });

      eventSource.onerror = () => {
        // SSE disconnected or closed
      };
    } catch {
      // EventSource not supported
    }

    const interval = setInterval(fetchStatus, 15000);

    return () => {
      clearInterval(interval);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, []);

  const triggerSync = async () => {
    const controller = new AbortController();
    syncAbortControllerRef.current = controller;

    try {
      setIsSyncing(true);

      const resp = await fetch(`${API_BASE_URL}/api/v1/gmail/sync`, {
        method: 'POST',
        credentials: 'include',
        signal: controller.signal,
      });

      if (!resp.ok) {
        if (resp.status === 409) {
          setIsSyncing(true);
          return;
        }
        let msg = `Sync rejected (HTTP ${resp.status}).`;
        try {
          const detail = await resp.json();
          msg = detail.detail || detail.message || msg;
        } catch {
          try {
            msg = await resp.text();
          } catch { /* keep default */ }
        }
        toast.error(msg);
        if (resp.status === 400 || resp.status === 401) {
          fetchStatus();
        }
        return;
      }

      fetchStatus();
    } catch (err: any) {
      setIsSyncing(false);
      if (err?.name === 'AbortError') return;
      const msg = err?.message === 'Failed to fetch' || err?.name === 'TypeError'
        ? 'Connection to backend failed (service may be waking up or restarting). Please retry in a few moments.'
        : (err?.message || 'Network error');
      toast.error(`Sync attempt failed: ${msg}`);
    } finally {
      if (syncAbortControllerRef.current === controller) {
        setIsSyncing(false);
      }
    }
  };

  const triggerSyncOlder = async () => {
    try {
      setIsLoadingOlder(true);
      const resp = await fetch(`${API_BASE_URL}/api/v1/gmail/sync-older?count=50`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!resp.ok) {
        if (resp.status === 409) {
          setIsSyncing(true);
          return;
        }
        let msg = `Request failed (HTTP ${resp.status}).`;
        if (resp.status === 404) {
          msg = 'Backend is updating. Please try again in a few moments.';
        } else {
          try {
            const detail = await resp.json();
            msg = detail.detail || detail.message || msg;
          } catch { /* ignore */ }
        }
        toast.error(msg);
        return;
      }
      fetchStatus();
    } catch (err: any) {
      toast.error(`Failed to load older emails: ${err?.message || 'Network error'}`);
    } finally {
      setIsLoadingOlder(false);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full rounded-xl glass p-3 text-xs text-slate-500 space-y-2">
        <div className="h-3 skeleton w-2/3"></div>
        <div className="h-2 skeleton w-1/2"></div>
      </div>
    );
  }

  if (!statusData?.connected) {
    return (
      <div className="w-full rounded-xl glass accent-top p-3 text-slate-300 space-y-2.5">
        <div>
          <h3 className="text-xs font-medium text-white flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-sky-400" />
            Gmail Disconnected
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            Your Google authorization expired or is not connected. Reconnect to sync emails and drafts.
          </p>
        </div>
        <a
          href={`${API_BASE_URL}/api/v1/auth/google/login`}
          className="w-full btn-primary px-3 py-1.5 text-[11px]"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Reconnect Google</span>
        </a>
      </div>
    );
  }

  const syncState = statusData.sync_state;
  const isFailed = syncState?.sync_status === 'FAILED';
  const isSuccess = syncState?.sync_status === 'COMPLETED';

  return (
    <div className="w-full rounded-xl glass accent-top p-3 text-slate-100">
      {/* Header */}
      <div className="mb-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-white flex items-center gap-1.5 tracking-tight">
            <span>Gmail Ingestion</span>
          </h3>
          <span
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              isSyncing || isLoadingOlder
                ? 'bg-sky-400 animate-soft-pulse shadow-[0_0_8px_rgba(56,189,248,0.85)]'
                : isSuccess
                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.55)]'
                : isFailed
                ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.45)]'
                : 'bg-slate-600'
            }`}
            title={`Status: ${syncState?.sync_status || 'IDLE'}`}
          />
        </div>

        <p
          className="mt-0.5 truncate text-[11px] text-slate-400 tabular-mono"
          title={statusData.email || ''}
        >
          {statusData.email || 'Gmail account'}
        </p>
      </div>

      {/* Sync Information Card */}
      <div className="rounded-lg glass-inset p-2 space-y-1.5">
        {/* Live SSE Notification Toast */}
        {liveEventMessage && (
          <div className="flex items-center gap-1.5 rounded bg-sky-500/10 border border-sky-500/25 px-2 py-1 text-[10px] text-sky-200">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping shrink-0" />
            <span className="truncate">{liveEventMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          {/* Status */}
          <div className="min-w-0">
            <span className="block text-[9px] font-medium uppercase tracking-wider text-slate-500">
              State
            </span>
            <div
              className={`mt-0.5 truncate text-[11px] font-semibold tabular-mono ${
                isSuccess
                  ? 'text-emerald-400'
                  : isFailed
                  ? 'text-rose-400'
                  : isSyncing
                  ? 'text-sky-400'
                  : 'text-slate-300'
              }`}
            >
              {isSyncing ? 'SYNCING' : syncState?.sync_status || 'IDLE'}
            </div>
          </div>

          {/* Messages */}
          <div className="min-w-0 text-right">
            <span className="block text-[9px] font-medium uppercase tracking-wider text-slate-500">
              Archived
            </span>
            <div className="mt-0.5 text-xs font-semibold text-white tabular-mono">
              {syncState?.synced_message_count || 0}
            </div>
          </div>

          {/* Last Synced */}
          <div className="col-span-2 border-t hairline pt-1.5 flex items-center justify-between">
            <span className="text-[9px] font-medium uppercase tracking-wider text-slate-500">
              Last Sync
            </span>
            <span className="text-[10px] tabular-mono text-slate-400">
              {syncState?.last_synced_at
                ? new Date(syncState.last_synced_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                : 'Never'}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-2.5 flex flex-col gap-1.5">
        <button
          onClick={triggerSync}
          disabled={isSyncing || isLoadingOlder}
          data-sync-button="true"
          className={`w-full px-2.5 py-1.5 text-xs ${
            isSyncing
              ? 'rounded-lg cursor-not-allowed bg-slate-800/70 text-slate-400 flex items-center justify-center gap-1.5'
              : 'btn-primary'
          }`}
        >
          {isSyncing ? (
            <>
              <RefreshCw className="w-3 h-3 animate-spin text-sky-400" />
              <span>Syncing Inbox...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-3 h-3" />
              <span>Sync Inbox</span>
            </>
          )}
        </button>

        <button
          onClick={triggerSyncOlder}
          disabled={isSyncing || isLoadingOlder}
          className={`w-full btn-ghost px-2.5 py-1.5 text-xs ${
            isLoadingOlder ? 'cursor-not-allowed opacity-60' : ''
          }`}
          title="Fetch the next batch of 50 older emails from your Gmail archive"
        >
          {isLoadingOlder ? (
            <>
              <RefreshCw className="w-2.5 h-2.5 animate-spin text-sky-400" />
              <span>Loading Older...</span>
            </>
          ) : (
            <>
              <ArrowDown className="w-3 h-3 text-slate-400" />
              <span>Load Older (+50)</span>
            </>
          )}
        </button>
      </div>

      {/* Error Message Pill */}
      {syncState?.error_message && isFailed && (
        <div className="mt-2 rounded-lg border border-red-500/20 bg-red-950/30 p-2 text-[10px] leading-relaxed text-red-300 flex items-start gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-400 mt-0.5" />
          <span>{syncState.error_message}</span>
        </div>
      )}
    </div>
  );
};
