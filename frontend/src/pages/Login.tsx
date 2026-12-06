import React from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, MailCheck, Zap } from 'lucide-react';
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
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-container-lowest p-8 flex flex-col gap-6">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-primary text-on-primary">
            <MailCheck className="w-4 h-4" />
          </span>
          <span className="font-headline text-lg font-bold text-on-surface">MailOps AI</span>
        </div>

        <div className="flex flex-col gap-1.5">
          <h1 className="font-headline text-2xl font-bold text-on-surface">Sign in to your workspace</h1>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Connect Google Workspace to sync threads, extract commitments, and trace operational blockers.
          </p>
        </div>

        {displayError && (
          <div className="rounded border border-secondary/30 bg-secondary-soft p-3 text-xs text-on-secondary-soft flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <span className="leading-relaxed">{displayError}</span>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              clearError();
              login();
            }}
            className="w-full rounded border border-outline-variant bg-surface-container-lowest py-2.5 text-xs font-semibold text-on-surface hover:bg-surface-container-low transition-colors"
          >
            Continue with Google OAuth
          </button>

          <button
            type="button"
            onClick={() => loginDemo()}
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded bg-primary py-2.5 text-xs font-semibold text-on-primary hover:bg-primary-container disabled:opacity-50 transition-colors"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Try Interactive Demo</span>
          </button>
        </div>
      </div>
    </div>
  );
};
