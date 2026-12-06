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
      <div className="w-full rounded border border-outline-variant bg-surface-container-lowest p-3 text-xs text-on-surface-variant space-y-2 animate-pulse">
        <div className="h-3 bg-surface-container rounded w-2/3"></div>
        <div className="h-2 bg-surface-container rounded w-1/2"></div>
      </div>
    );
  }

  if (!statusData?.connected) {
    return (
      <div className="w-full rounded border border-outline-variant bg-surface-container-lowest p-3 text-on-surface space-y-2.5">
        <div>
          <h3 className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-primary" />
            Gmail Disconnected
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-on-surface-variant">
            Your Google authorization expired or is not connected. Reconnect to sync emails and drafts.
          </p>
        </div>
        <a
          href={`${API_BASE_URL}/api/v1/auth/google/login`}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded bg-primary hover:bg-primary-container px-3 py-1.5 text-[11px] font-medium text-on-primary transition-colors"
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
    <div className="w-full rounded border border-outline-variant bg-surface-container-lowest p-3 text-on-surface">
      {/* Header */}
      <div className="mb-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-on-surface flex items-center gap-1.5">
            <span>Gmail Ingestion</span>
          </h3>
          <span
            className={`w-2 h-2 rounded-full ${
              isSyncing || isLoadingOlder
                ? 'bg-primary animate-pulse'
                : isSuccess
                ? 'bg-success'
                : isFailed
                ? 'bg-secondary'
                : 'bg-outline'
            }`}
            title={`Status: ${syncState?.sync_status || 'IDLE'}`}
          />
        </div>

        <p
          className="mt-0.5 truncate text-[11px] text-on-surface-variant tabular-mono"
          title={statusData.email || ''}
        >
          {statusData.email || 'Gmail account'}
        </p>
      </div>

      {/* Sync Information Card */}
      <div className="rounded bg-surface-container-low border border-outline-variant p-2 space-y-1.5">
        {/* Live SSE Notification Toast */}
        {liveEventMessage && (
          <div className="flex items-center gap-1.5 rounded bg-primary-soft border border-primary/20 px-2 py-1 text-[10px] text-on-primary-soft">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping shrink-0" />
            <span className="truncate">{liveEventMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          {/* Status */}
          <div className="min-w-0">
            <span className="block text-[9px] font-medium uppercase tracking-wider text-on-surface-variant">
              State
            </span>
            <div
              className={`mt-0.5 truncate text-[11px] font-semibold tabular-mono ${
                isSuccess
                  ? 'text-success'
                  : isFailed
                  ? 'text-secondary'
                  : isSyncing
                  ? 'text-primary'
                  : 'text-on-surface'
              }`}
            >
              {isSyncing ? 'SYNCING' : syncState?.sync_status || 'IDLE'}
            </div>
          </div>

          {/* Messages */}
          <div className="min-w-0 text-right">
            <span className="block text-[9px] font-medium uppercase tracking-wider text-on-surface-variant">
              Archived
            </span>
            <div className="mt-0.5 text-xs font-semibold text-on-surface tabular-mono">
              {syncState?.synced_message_count || 0}
            </div>
          </div>

          {/* Last Synced */}
          <div className="col-span-2 border-t border-outline-variant pt-1.5 flex items-center justify-between">
            <span className="text-[9px] font-medium uppercase tracking-wider text-on-surface-variant">
              Last Sync
            </span>
            <span className="text-[10px] tabular-mono text-on-surface-variant">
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
          className={`w-full rounded px-2.5 py-1.5 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            isSyncing
              ? 'cursor-not-allowed bg-surface-container text-on-surface-variant'
              : 'bg-primary hover:bg-primary-container text-on-primary'
          }`}
        >
          {isSyncing ? (
            <>
              <RefreshCw className="w-3 h-3 animate-spin text-primary" />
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
          className={`w-full rounded border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface px-2.5 py-1.5 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            isLoadingOlder ? 'cursor-not-allowed opacity-60' : ''
          }`}
          title="Fetch the next batch of 50 older emails from your Gmail archive"
        >
          {isLoadingOlder ? (
            <>
              <RefreshCw className="w-2.5 h-2.5 animate-spin text-primary" />
              <span>Loading Older...</span>
            </>
          ) : (
            <>
              <ArrowDown className="w-3 h-3 text-on-surface-variant" />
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
