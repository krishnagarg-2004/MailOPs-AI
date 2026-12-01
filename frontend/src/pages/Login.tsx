import React from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Sparkles, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  auth_failed: 'Google authentication failed. Please try signing in again.',
  invalid_state: 'OAuth session expired or invalid state. Please retry sign-in.',
  access_denied: 'Google sign-in was cancelled or access was denied.',
  missing_code_or_state: 'Incomplete OAuth response from Google. Please try again.',
};

export const Login: React.FC = () => {
  const { login, loginDemo, isAuthenticated, isLoading, authError, clearError } = useAuth();
  const [searchParams] = useSearchParams();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const urlError = searchParams.get('error');
  const displayError =
    authError || (urlError ? OAUTH_ERROR_MESSAGES[urlError] || `Authentication error: ${urlError}` : null);

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink text-slate-200 font-sans p-4 relative overflow-hidden">
      {/* Aurora ambient lighting */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[560px] h-[300px] bg-sky-500/[0.08] rounded-full blur-[140px] pointer-events-none animate-aurora-1" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/3 w-[420px] h-[240px] bg-indigo-500/[0.06] rounded-full blur-[120px] pointer-events-none animate-aurora-2" />

      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.05 }}
        className="max-w-md w-full p-8 sm:p-10 glass-strong rounded-3xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl space-y-6 text-center relative z-10"
      >
        <div>
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, type: 'spring', stiffness: 180, damping: 14 }}
            className="w-12 h-12 rounded-2xl bg-gradient-to-b from-slate-700/90 to-slate-950 flex items-center justify-center text-sky-400 shadow-[0_0_30px_-4px_rgba(56,189,248,0.6)] border border-sky-500/30 mx-auto mb-4 select-none"
          >
            <Sparkles className="w-6 h-6" />
          </motion.div>
          <h1 className="text-2xl font-semibold tracking-tight text-white flex items-center justify-center gap-2">
            <span>MailOps</span>
            <span className="text-indigo-300 text-[10px] tabular-mono font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 tracking-wider">
              AI
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Enterprise Communication & Work Intelligence Terminal</p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.5 }}
          className="bg-ink-panel/60 p-4 rounded-2xl border border-white/[0.07] text-left space-y-1.5"
        >
          <div className="flex items-center gap-2 text-slate-200 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-soft-pulse shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
            <span className="text-xs">Single Sign-On Ready</span>
          </div>
          <p className="text-slate-500 leading-relaxed text-[11px]">
            Connect your Google Workspace mailbox to unlock AI intelligence, document OCR, grounded RAG search, and human-reviewed reply drafting.
          </p>
        </motion.div>

        {displayError && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-rose-950/30 border border-rose-500/30 rounded-2xl p-3.5 text-left text-xs text-rose-200 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{displayError}</span>
          </motion.div>
        )}

        <motion.button
          onClick={() => {
            clearError();
            login();
          }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.97 }}
          className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-gradient-to-r from-sky-400 to-indigo-500 text-slate-950 font-semibold text-sm rounded-xl shadow-[0_10px_34px_-6px_rgba(56,189,248,0.6)] transition-shadow active:scale-[0.97]"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          Sign in with Google
        </motion.button>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-white/[0.07]"></div>
          <span className="flex-shrink mx-3 text-[10px] uppercase tracking-wider text-slate-500 tabular-mono">Or</span>
          <div className="flex-grow border-t border-white/[0.07]"></div>
        </div>

        <motion.button
          onClick={() => loginDemo()}
          disabled={isLoading}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.97 }}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.09] hover:border-sky-500/35 text-slate-300 hover:text-white font-medium text-sm rounded-xl transition-colors shadow-sm"
        >
          <Zap className="w-3.5 h-3.5 text-sky-400" />
          <span>Launch Interactive Demo Showcase</span>
        </motion.button>
      </motion.div>
    </div>
  );
};
