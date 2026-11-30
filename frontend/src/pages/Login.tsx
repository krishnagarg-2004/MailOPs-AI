import React from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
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
    <div className="min-h-screen flex items-center justify-center bg-[#000000] text-[#f4f4f5] font-sans p-4 relative overflow-hidden">
      {/* Subtle bioluminescent ambient lighting */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[520px] h-[280px] bg-cyan-500/[0.07] rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/3 w-[360px] h-[200px] bg-indigo-500/[0.05] rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-md w-full p-8 sm:p-10 specular-card rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.85)] backdrop-blur-2xl space-y-6 text-center relative z-10">
        <div>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-zinc-800 to-zinc-950 flex items-center justify-center text-cyan-400 shadow-sm border border-cyan-500/30 mx-auto mb-3.5 select-none">
            <Sparkles className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-white flex items-center justify-center gap-2">
            <span>MailOps</span>
            <span className="text-indigo-300 text-[10px] tabular-mono font-medium px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 tracking-wider">
              AI
            </span>
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Enterprise Communication & Work Intelligence Terminal
          </p>
        </div>

        <div className="bg-[#09090b] p-3.5 rounded-xl border border-white/[0.06] text-left text-xs space-y-1.5 text-zinc-300">
          <div className="flex items-center gap-2 text-zinc-200 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_rgba(6,182,212,0.8)]"></span>
            <span>Single Sign-On Ready</span>
          </div>
          <p className="text-zinc-500 leading-relaxed text-[11px]">
            Connect your Google Workspace mailbox to unlock AI intelligence, document OCR, grounded RAG search, and human-reviewed reply drafting.
          </p>
        </div>

        {displayError && (
          <div className="bg-red-950/40 border border-red-500/30 rounded-xl p-3 text-left text-xs text-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{displayError}</span>
          </div>
        )}

        <button
          onClick={() => {
            clearError();
            login();
          }}
          className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-cyan-500 hover:bg-cyan-400 text-black font-semibold text-xs sm:text-sm rounded-lg shadow-[0_0_20px_-4px_rgba(6,182,212,0.45)] transition-all duration-200 ease-out active:scale-[0.99]"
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
        </button>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-white/[0.06]"></div>
          <span className="flex-shrink mx-3 text-[10px] uppercase tracking-wider text-zinc-500 tabular-mono">Or</span>
          <div className="flex-grow border-t border-white/[0.06]"></div>
        </div>

        <button
          onClick={() => loginDemo()}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] hover:border-cyan-500/35 text-zinc-300 hover:text-white font-medium text-xs sm:text-sm rounded-lg transition-all duration-200 ease-out shadow-sm active:scale-[0.99]"
        >
          <Zap className="w-3.5 h-3.5 text-cyan-400" />
          <span>Launch Interactive Demo Showcase</span>
        </button>
      </div>
    </div>
  );
};
