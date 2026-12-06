import React, { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Inbox,
  FileText,
  Search,
  Network,
  Menu,
  ChevronLeft,
  MailCheck,
  Command,
  LogOut,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { GmailSyncWidget } from './GmailSyncWidget';
import { CommandPalette } from './CommandPalette';

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const { toast, requestConfirmation } = useToast();
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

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

  const navItems = [
    { path: '/dashboard', label: 'Inbox & AI Reply', icon: Inbox },
    { path: '/documents', label: 'Documents & OCR', icon: FileText },
    { path: '/search', label: 'Grounded RAG', icon: Search },
    { path: '/graph', label: 'Action Graph', icon: Network },
  ];

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col">
      {/* Alabaster & Cobalt Top Bar */}
      <header className="h-14 bg-surface-container-lowest border-b border-outline-variant px-4 md:px-6 flex items-center justify-between shrink-0 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container border border-transparent hover:border-outline-variant transition-colors"
            title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-label="Toggle Navigation Sidebar"
          >
            {isSidebarCollapsed ? <Menu className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-primary text-on-primary">
              <MailCheck className="w-4 h-4" />
            </span>
            <div className="flex items-center gap-2">
              <span className="font-headline text-sm font-bold tracking-tight text-on-surface">MailOps AI</span>
              <span className="font-mono text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary-soft text-on-primary-soft">
                WORKSPACE
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <button
            type="button"
            onClick={() => {
              requestConfirmation({
                title: 'Seed Enterprise Demo Data',
                message: 'Populate mailbox with simulated customer escalations, supplier invoices, and graph dependencies?',
                confirmLabel: 'Load Demo Data',
                onConfirm: async () => {
                  try {
                    const res = await api.seedDemoData();
                    toast.success(res.message || 'Demo data successfully loaded!');
                    setTimeout(() => window.location.reload(), 600);
                  } catch (e: any) {
                    toast.error(`Demo seed failed: ${e.message}`);
                  }
                },
              });
            }}
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface text-xs px-2.5 py-1.5 font-medium transition-colors"
            title="Populate account with sample enterprise data"
          >
            <Zap className="w-3.5 h-3.5 text-primary" />
            <span className="hidden sm:inline">Seed Demo</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCommandPaletteOpen(true)}
            className="inline-flex items-center gap-2 rounded border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface text-xs px-2.5 py-1.5 font-medium transition-colors"
          >
            <Command className="w-3.5 h-3.5 text-primary" />
            <span className="hidden sm:inline">Jump to</span>
            <kbd className="font-mono text-[10px] bg-surface-container-lowest text-on-surface-variant px-1.5 py-0.5 rounded border border-outline-variant">
              ⌘K
            </kbd>
          </button>

          <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-outline-variant">
            <div className="w-7 h-7 rounded-full bg-primary-soft border border-outline-variant flex items-center justify-center font-semibold text-on-primary-soft text-xs select-none">
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : user?.email ? user.email.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="text-right">
              <div className="text-xs font-medium text-on-surface leading-tight">{user?.full_name || 'User Account'}</div>
              <div className="font-mono text-[10px] text-on-surface-variant leading-tight">{user?.email}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            className="p-1.5 text-on-surface-variant hover:text-secondary hover:bg-secondary-soft rounded border border-transparent hover:border-outline-variant transition-colors"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Application Body */}
      <div className="flex flex-1 min-h-0">
        {/* Left Rail Sidebar */}
        <aside
          className={`${
            isSidebarCollapsed ? 'w-16' : 'w-60'
          } shrink-0 bg-surface-container-low border-r border-outline-variant flex flex-col overflow-y-auto transition-all duration-150 z-30`}
        >
          <div className="p-3 border-b border-outline-variant">
            {isSidebarCollapsed ? (
              <div className="flex justify-center p-2 text-primary" title="Gmail Sync">
                <Inbox className="w-4 h-4" />
              </div>
            ) : (
              <GmailSyncWidget />
            )}
          </div>

          <nav className="p-2 space-y-0.5">
            {!isSidebarCollapsed && (
              <div className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant px-3 py-2">
                Workspaces
              </div>
            )}

            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={isSidebarCollapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center ${isSidebarCollapsed ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2'} rounded text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-primary-soft text-on-primary-soft font-semibold'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary' : 'text-on-surface-variant'}`} />
                      {!isSidebarCollapsed && <span>{item.label}</span>}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace Area */}
        <main className="flex-1 min-w-0 overflow-y-auto bg-surface flex flex-col">
          <div className="max-w-[1600px] mx-auto w-full flex-1 flex flex-col">
            <Outlet />
          </div>
        </main>
      </div>

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </div>
  );
};
