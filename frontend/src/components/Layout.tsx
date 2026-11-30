import React, { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Inbox,
  FileText,
  Search,
  Network,
  Menu,
  ChevronLeft,
  Sparkles,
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
    { path: '/documents', label: 'Document OCR', icon: FileText },
    { path: '/search', label: 'Search & RAG Chat', icon: Search },
    { path: '/graph', label: 'Action Graph', icon: Network },
  ];

  return (
    <div className="min-h-screen bg-[#000000] text-[#f4f4f5] font-sans flex flex-col selection:bg-cyan-500/20 selection:text-cyan-200">
      {/* Liquid-Glass Navigation Header */}
      <header className="h-14 liquid-glass-bar px-4 md:px-6 flex items-center justify-between shrink-0 sticky top-0 z-40 transition-all duration-200 ease-out">
        {/* Brand & Sidebar Toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-cyan-300 hover:bg-white/[0.05] border border-transparent hover:border-cyan-500/30 transition-all duration-200 ease-out active:scale-[0.99]"
            title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-label="Toggle Navigation Sidebar"
          >
            {isSidebarCollapsed ? (
              <Menu className="w-4 h-4 text-zinc-400" />
            ) : (
              <ChevronLeft className="w-4 h-4 text-zinc-400" />
            )}
          </button>

          {/* Brand Capsule */}
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-b from-zinc-800/90 to-zinc-950 flex items-center justify-center text-cyan-400 shadow-sm border border-cyan-500/25 select-none">
              <Sparkles className="w-3.5 h-3.5" />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-white">MailOps</span>
              <span className="text-[10px] tabular-mono font-medium tracking-wider text-indigo-300 px-1.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30">
                AI
              </span>
            </div>
          </div>
        </div>

        {/* Global Controls & User Info */}
        <div className="flex items-center gap-2 md:gap-3">
          <button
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
            className="flex items-center gap-1.5 bg-white/[0.03] hover:bg-cyan-500/10 text-zinc-300 hover:text-cyan-300 border border-white/[0.08] hover:border-cyan-500/35 text-xs px-2.5 py-1.5 rounded-lg transition-all duration-200 ease-out font-medium active:scale-[0.99]"
            title="Populate account with sample enterprise data"
          >
            <Zap className="w-3 h-3 text-cyan-400" />
            <span className="hidden sm:inline">Seed Demo</span>
          </button>

          {/* Command Bar Trigger Pill */}
          <button
            onClick={() => setIsCommandPaletteOpen(true)}
            className="flex items-center gap-2 bg-white/[0.03] hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-100 border border-white/[0.08] hover:border-cyan-500/35 text-xs px-2.5 py-1.5 rounded-full transition-all duration-200 ease-out font-medium active:scale-[0.99] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
          >
            <Command className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline text-xs">Command</span>
            <kbd className="text-[10px] tabular-mono bg-white/[0.06] text-zinc-300 px-1.5 py-0.5 rounded-full border border-white/[0.08]">
              ⌘K
            </kbd>
          </button>

          {/* User Account Capsule */}
          <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-white/[0.06]">
            <div className="w-6 h-6 rounded-full bg-gradient-to-b from-zinc-800 to-zinc-900 border border-cyan-500/25 flex items-center justify-center font-bold text-cyan-300 text-[11px] select-none">
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : user?.email ? user.email.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="text-right">
              <div className="text-xs font-medium text-zinc-200 leading-tight">
                {user?.full_name || 'User Account'}
              </div>
              <div className="text-[10px] text-zinc-500 tabular-mono leading-tight">
                {user?.email}
              </div>
            </div>
          </div>

          <button
            onClick={() => logout()}
            className="p-1.5 text-zinc-400 hover:text-cyan-300 hover:bg-white/[0.05] rounded-lg border border-transparent hover:border-white/[0.08] transition-all duration-200 ease-out active:scale-[0.99]"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Application Main Layout */}
      <div className="flex flex-1 min-h-0">
        {/* Left Rail Sidebar */}
        <aside
          className={`${
            isSidebarCollapsed ? 'w-16' : 'w-60'
          } shrink-0 bg-[#050507] border-r border-white/[0.06] flex flex-col overflow-y-auto transition-all duration-200 ease-out z-30`}
        >
          {/* Gmail Synchronization Widget Container */}
          <div className="p-3 border-b border-white/[0.06]">
            {isSidebarCollapsed ? (
              <div className="flex justify-center p-2 text-cyan-400" title="Gmail Sync Active">
                <Inbox className="w-4 h-4" />
              </div>
            ) : (
              <GmailSyncWidget />
            )}
          </div>

          {/* Navigation Links */}
          <nav className="p-2 space-y-0.5">
            {!isSidebarCollapsed && (
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 px-3 py-2">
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
                    `flex items-center ${
                      isSidebarCollapsed ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2'
                    } rounded-lg text-xs font-medium transition-all duration-200 ease-out active:scale-[0.99] ${
                      isActive
                        ? 'bg-[#0f0f12] text-white border border-cyan-500/35 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_0_16px_-4px_rgba(6,182,212,0.2)] font-semibold'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.03] border border-transparent'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-zinc-400'}`} />
                      {!isSidebarCollapsed && <span>{item.label}</span>}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace Area */}
        <main className="flex-1 min-w-0 overflow-y-auto p-4 md:p-6 bg-[#000000]">
          <div className="max-w-[1600px] mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Global Command Palette (Cmd+K / Ctrl+K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </div>
  );
};
