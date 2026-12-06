import React, { useState } from 'react';
import {
  Bolt,
  Command,
  Download,
  FileText,
  Inbox,
  LogOut,
  MailCheck,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';

export type NavView = 'inbox' | 'graph' | 'rag' | 'docs';

interface WorkspaceShellProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onQuickFilter: (cat: 'blocker' | 'invoice' | 'sla') => void;
  onSyncGmail?: () => void;
  isSyncing?: boolean;
  onSeedDemo?: () => void;
  onExportDigest?: () => void;
  onOpenCommandPalette?: () => void;
  onLogout?: () => void;
  userName?: string;
  userEmail?: string;
  sseConnected?: boolean;
  children: React.ReactNode;
}

const TITLES: Record<NavView, string> = {
  inbox: 'Threads & Triage',
  graph: 'Action Graph',
  rag: 'Grounded RAG Search',
  docs: 'Documents & OCR',
};

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeView,
  onNavigate,
  searchQuery,
  onSearchChange,
  onQuickFilter,
  onSyncGmail,
  isSyncing = false,
  onSeedDemo,
  onExportDigest,
  onOpenCommandPalette,
  onLogout,
  userName = 'Ops Desk',
  userEmail = 'ops@mailops.ai',
  sseConnected = true,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const initials = (userName || userEmail || 'U')
    .split(/\s+/)
    .map((p) => p.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  const navItems: { id: NavView; label: string; icon: React.ReactNode }[] = [
    { id: 'inbox', label: 'Threads', icon: <Inbox className="w-4 h-4 shrink-0" /> },
    { id: 'graph', label: 'Action Graph', icon: <Network className="w-4 h-4 shrink-0" /> },
    { id: 'rag', label: 'RAG Search', icon: <Sparkles className="w-4 h-4 shrink-0" /> },
    { id: 'docs', label: 'Documents', icon: <FileText className="w-4 h-4 shrink-0" /> },
  ];

  return (
    <div className="min-h-screen flex bg-surface text-on-surface font-body antialiased">
      {/* Sticky Collapsible Deep-Ink Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`${
          collapsed ? 'w-[72px]' : 'w-[232px]'
        } shrink-0 bg-inverse-surface text-inverse-on-surface flex flex-col justify-between lg:sticky lg:top-0 self-start min-h-screen transition-all duration-200`}
      >
        <div className="flex flex-col">
          {/* Brand Header + Collapse Toggle */}
          <div
            className={`px-5 py-5 flex items-center ${
              collapsed ? 'flex-col justify-center gap-2' : 'justify-between gap-2'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container shrink-0">
                <MailCheck className="w-4 h-4" />
              </span>
              {!collapsed && (
                <span className="font-headline text-lg font-bold text-inverse-on-surface truncate">
                  MailOps
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {!collapsed && <span className="font-mono text-[11px] text-outline-variant">v2.4</span>}
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="inline-flex items-center justify-center w-7 h-7 rounded text-outline-variant hover:text-inverse-on-surface hover:bg-on-surface-variant transition-colors"
              >
                {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Workspace Nav */}
          <nav className="px-3 py-2 flex flex-col gap-1" aria-label="Workspace views">
            {!collapsed && (
              <p className="font-semibold text-[11px] text-outline-variant px-2.5 pt-1 pb-1">Workspace</p>
            )}
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => onNavigate(item.id)}
                  className={`flex items-center ${
                    collapsed ? 'justify-center' : 'justify-between'
                  } gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'text-inverse-on-surface hover:bg-on-surface-variant'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {!collapsed && <span>{item.label}</span>}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Saved Queues */}
          <div className="px-3 py-4 mt-2 flex flex-col gap-1">
            {!collapsed && (
              <p className="font-semibold text-[11px] text-outline-variant px-2.5 pb-1">Saved Queues</p>
            )}
            {[
              { id: 'blocker' as const, label: 'P1 Blockers', dot: 'bg-secondary-container' },
              { id: 'invoice' as const, label: 'Net 15 Invoices', dot: 'bg-primary-soft' },
              { id: 'sla' as const, label: 'SLA Risk < 8h', dot: 'bg-warning-container' },
            ].map((q) => (
              <button
                key={q.id}
                type="button"
                title={q.label}
                onClick={() => onQuickFilter(q.id)}
                className={`flex items-center ${
                  collapsed ? 'justify-center' : 'justify-between'
                } gap-2 rounded-lg text-inverse-on-surface hover:bg-on-surface-variant px-3 py-1.5 text-xs transition-colors`}
              >
                <span className="flex items-center gap-2.5">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${q.dot}`} />
                  {!collapsed && <span>{q.label}</span>}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Status & Profile */}
        <div className="p-4 flex flex-col gap-3">
          <div
            className={`flex items-center ${
              collapsed ? 'justify-center' : 'justify-between'
            } gap-2 rounded-lg bg-on-surface-variant px-3 py-1.5`}
          >
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full shrink-0 ${sseConnected ? 'bg-success-container' : 'bg-warning-container'}`} />
              {!collapsed && <span className="text-[11px] font-medium text-inverse-on-surface">Gmail SSE</span>}
            </span>
            {!collapsed && (
              <span className="font-mono text-[11px] text-inverse-on-surface">
                {isSyncing ? 'Syncing' : 'Live'}
              </span>
            )}
          </div>
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-2 pt-1`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary text-on-primary text-[11px] font-semibold shrink-0">
                {initials}
              </span>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-medium text-inverse-on-surface truncate">{userName}</p>
                  <p className="font-mono text-[11px] text-outline-variant truncate">{userEmail}</p>
                </div>
              )}
            </div>
            {!collapsed && onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="Logout"
                aria-label="Logout"
                className="p-1.5 rounded text-outline-variant hover:text-inverse-on-surface hover:bg-on-surface-variant transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Right Workspace Shell */}
      <div className="flex-1 min-w-0 flex flex-col bg-surface">
        <header className="sticky top-0 z-20 bg-surface-container-lowest border-b border-outline-variant px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-headline text-xl font-bold text-on-surface">{TITLES[activeView]}</h1>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg bg-surface-container-low border border-outline-variant px-3 py-1.5 w-64 sm:w-72 focus-within:border-primary focus-within:bg-surface-container-lowest">
              <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search contacts, accounts, or threads..."
                aria-label="Search contacts, accounts, or threads"
                className="w-full bg-transparent border-0 p-0 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              />
            </div>

            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Open Command Palette (⌘K)"
                className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant px-2.5 py-1.5 text-xs font-medium text-on-surface hover:bg-surface-container-low transition-colors"
              >
                <Command className="w-3.5 h-3.5 text-primary" />
                <kbd className="font-mono text-[10px] text-on-surface-variant">⌘K</kbd>
              </button>
            )}

            <button
              type="button"
              data-sync-button="true"
              disabled={isSyncing}
              onClick={onSyncGmail}
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-surface-container-low disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-primary ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Gmail'}</span>
            </button>

            <button
              type="button"
              onClick={onSeedDemo}
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-surface-container-low transition-colors"
            >
              <Bolt className="w-3.5 h-3.5 text-primary" />
              <span>Seed Demo</span>
            </button>

            <button
              type="button"
              onClick={onExportDigest}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-on-primary hover:bg-primary-container transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Digest</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex flex-col min-w-0 relative">{children}</main>
      </div>
    </div>
  );
};
