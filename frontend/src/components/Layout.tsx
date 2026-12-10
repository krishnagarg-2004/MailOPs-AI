import React, { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { CommandPalette } from './CommandPalette';
import { NavView, WorkspaceShell } from './WorkspaceShell';

export interface WorkspaceOutletContext {
  globalSearchQuery: string;
  quickFilter: 'all' | 'blocker' | 'invoice' | 'sla';
  setQuickFilter: (f: 'all' | 'blocker' | 'invoice' | 'sla') => void;
  syncNonce: number;
  isSyncing: boolean;
}

const PATH_TO_VIEW: Record<string, NavView> = {
  '/dashboard': 'inbox',
  '/graph': 'graph',
  '/search': 'rag',
  '/documents': 'docs',
};

const VIEW_TO_PATH: Record<NavView, string> = {
  inbox: '/dashboard',
  graph: '/graph',
  rag: '/search',
  docs: '/documents',
};

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const { toast, requestConfirmation } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<'all' | 'blocker' | 'invoice' | 'sla'>('all');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNonce, setSyncNonce] = useState(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const activeView: NavView = PATH_TO_VIEW[location.pathname] ?? 'inbox';

  const handleNavigate = (view: NavView) => {
    navigate(VIEW_TO_PATH[view]);
  };

  const handleQuickFilter = (cat: 'blocker' | 'invoice' | 'sla') => {
    setQuickFilter(cat);
    if (location.pathname !== '/dashboard') {
      navigate('/dashboard');
    }
  };

  const handleSyncGmail = async () => {
    if (isSyncing) return;
    try {
      setIsSyncing(true);
      const res = await api.triggerGmailSync();
      if (res?.status === 'UP_TO_DATE') {
        toast.info(res.message || 'Mailbox is already up to date.');
        setIsSyncing(false);
        return;
      }

      // Poll /gmail/status until background sync finishes (COMPLETED or FAILED)
      const startedAt = Date.now();
      let consecutiveErrors = 0;
      while (Date.now() - startedAt < 90000) {
        await new Promise((r) => setTimeout(r, 1200));
        try {
          const statusRes = await api.getGmailStatus();
          consecutiveErrors = 0;
          const st = statusRes?.sync_state?.sync_status;
          if (st && st !== 'SYNCING') {
            if (st === 'FAILED') {
              toast.error(statusRes?.sync_state?.error_message || 'Gmail synchronization failed.');
            } else {
              toast.success('Gmail synchronization completed.');
            }
            setSyncNonce((n) => n + 1);
            return;
          }
        } catch {
          consecutiveErrors += 1;
          if (consecutiveErrors >= 5) {
            toast.error('Lost connection to backend during sync. Please try again in a moment.');
            setSyncNonce((n) => n + 1);
            return;
          }
        }
      }
      toast.info('Sync is taking longer than expected; showing latest synced threads.');
      setSyncNonce((n) => n + 1);
    } catch (err: any) {
      const msg = err?.message || 'Gmail sync failed.';
      if (err?.status === 400 || err?.status === 401 || msg.toLowerCase().includes('oauth')) {
        requestConfirmation({
          title: 'Google Authorization Expired',
          message: 'Your Google OAuth session expired or is disconnected. Reconnect Google now to resume Gmail sync?',
          confirmLabel: 'Reconnect Google',
          onConfirm: () => {
            window.location.href = `${import.meta.env.VITE_API_BASE_URL ?? ''}/api/v1/auth/google/login`;
          },
        });
      } else {
        toast.error(`Sync error: ${msg}`);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportDigest = async () => {
    try {
      await api.downloadDigestExport('markdown');
      toast.success('Executive digest downloaded.');
    } catch (e: any) {
      toast.error(`Export failed: ${e.message}`);
    }
  };

  return (
    <>
      <WorkspaceShell
        activeView={activeView}
        onNavigate={handleNavigate}
        searchQuery={globalSearchQuery}
        onSearchChange={(q) => {
          setGlobalSearchQuery(q);
          if (location.pathname !== '/dashboard' && q.trim()) {
            navigate('/dashboard');
          }
        }}
        onQuickFilter={handleQuickFilter}
        onSyncGmail={handleSyncGmail}
        isSyncing={isSyncing}
        onExportDigest={handleExportDigest}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onLogout={logout}
        userName={user?.full_name || 'Ops Desk'}
        userEmail={user?.email || 'ops@mailops.ai'}
        sseConnected
      >
        <Outlet
          context={
            {
              globalSearchQuery,
              quickFilter,
              setQuickFilter,
              syncNonce,
              isSyncing,
            } satisfies WorkspaceOutletContext
          }
        />
      </WorkspaceShell>

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </>
  );
};
