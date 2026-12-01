import React, { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { GmailSyncWidget } from './GmailSyncWidget';
import { CommandPalette } from './CommandPalette';
import { AuroraBackdrop } from './AuroraBackdrop';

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

  const sidebarWidth = isSidebarCollapsed ? '4.5rem' : '15rem';

  return (
    <div className="relative min-h-screen bg-ink text-slate-200 font-sans overflow-hidden">
      <AuroraBackdrop className="fixed inset-0 z-0" />

      {/* Subtle top glow line above content */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-px z-50 pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(56,189,248,0.35), rgba(129,140,248,0.3), transparent)',
        }}
      />

      {/* Liquid Glass Navigation Header */}
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 160, damping: 22 }}
        className="glass-strong fixed top-0 left-0 right-0 z-40 border-b border-white/[0.07]"
        style={{ borderRadius: '0px 0 24px 24px', borderTop: 'none', borderLeft: 'none', borderRight: 'none' }}
      >
        <div className="h-14 px-4 md:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => setIsSidebarCollapsed((prev) => !prev)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-sky-300 hover:bg-white/[0.06] border border-transparent hover:border-sky-500/30 transition-colors"
              title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
              aria-label="Toggle Navigation Sidebar"
            >
              {isSidebarCollapsed ? <Menu className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </motion.button>

            {/* Brand */}
            <div className="flex items-center gap-2.5">
              <motion.div
                whileHover={{ rotate: -8, scale: 1.05 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                className="w-8 h-8 rounded-xl bg-gradient-to-b from-slate-700/90 to-slate-900 flex items-center justify-center text-sky-400 shadow-[0_0_20px_-2px_rgba(56,189,248,0.5)] border border-sky-500/30"
              >
                <Sparkles className="w-4 h-4" />
              </motion.div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-white">MailOps</span>
                <span className="text-[10px] tabular-mono font-semibold tracking-wider text-indigo-300 px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30">
                  AI
                </span>
              </div>
            </div>
          </div>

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
              className="flex items-center gap-1.5 bg-white/[0.03] hover:bg-sky-500/10 text-slate-300 hover:text-sky-300 border border-white/[0.08] hover:border-sky-500/35 text-xs px-2.5 py-1.5 rounded-xl transition-colors"
              title="Populate account with sample enterprise data"
            >
              <Zap className="w-3 h-3 text-sky-400" />
              <span className="hidden sm:inline">Seed Demo</span>
            </button>

            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="flex items-center gap-2 bg-white/[0.03] hover:bg-white/[0.06] text-slate-400 hover:text-white border border-white/[0.08] hover:border-sky-500/35 text-xs px-3 py-1.5 rounded-full transition-all"
            >
              <Command className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline text-xs">Command</span>
              <kbd className="text-[10px] tabular-mono bg-white/[0.06] text-slate-300 px-1.5 py-0.5 rounded-full border border-white/[0.08]">
                ⌘K
              </kbd>
            </button>

            <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-white/[0.06]">
              <div className="w-8 h-8 rounded-full bg-gradient-to-b from-slate-700 to-slate-900 border border-sky-500/25 flex items-center justify-center font-bold text-sky-300 text-[11px] select-none">
                {user?.full_name ? user.full_name.charAt(0).toUpperCase() : user?.email ? user.email.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-slate-200 leading-tight">{user?.full_name || 'User Account'}</div>
                <div className="text-[10px] text-slate-500 tabular-mono leading-tight">{user?.email}</div>
              </div>
            </div>

            <button
              onClick={() => logout()}
              className="p-1.5 text-slate-400 hover:text-sky-300 hover:bg-white/[0.05] rounded-xl border border-transparent hover:border-white/[0.08] transition-colors"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.header>

      <div className="flex flex-1 min-h-0">
        {/* Frosted Sidebar */}
        <motion.aside
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 140, damping: 20 }}
          className="fixed top-14 bottom-0 left-0 z-30 overflow-y-auto"
          style={{ width: sidebarWidth }}
        >
          <div
            className="h-full border-r border-white/[0.06] bg-[#070910]/80 backdrop-blur-2xl flex flex-col"
          >
            <div className="p-3 border-b border-white/[0.06]">
              <GmailSyncWidget />
            </div>

            <nav className="p-2 space-y-0.5">
              {!isSidebarCollapsed && (
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-3 py-2">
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
                      `flex items-center ${isSidebarCollapsed ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2'} rounded-xl text-xs font-medium transition-all duration-200 ease-out active:scale-[0.98] ${
                        isActive
                          ? 'bg-sky-500/10 text-white border border-sky-500/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_20px_-4px_rgba(56,189,248,0.35)] font-semibold'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.03] border border-transparent'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
                        {!isSidebarCollapsed && <span>{item.label}</span>}
                      </>
                    )}
                  </NavLink>
                );
              })}

              {/* Pro status pill */}
              <div className="pt-3 px-2">
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider">Work Intelligence</p>
                    <p className="text-[9px] text-slate-500 tabular-mono">v3.2 · All systems nominal</p>
                  </div>
                </div>
              </div>
            </nav>
          </div>
        </motion.aside>

        {/* Main Workspace Area */}
        <main className="flex-1 min-w-0 overflow-y-auto p-4 md:p-6 ml-[4.5rem] md:ml-[15rem]">
          <div className="max-w-[1600px] mx-auto w-full pb-10">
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
