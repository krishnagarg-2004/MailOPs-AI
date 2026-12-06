import React, { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'info' | 'success' | 'error' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

export interface ConfirmationOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDanger?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  toast: {
    success: (message: string, duration?: number) => void;
    error: (message: string, duration?: number) => void;
    info: (message: string, duration?: number) => void;
    warning: (message: string, duration?: number) => void;
  };
  requestConfirmation: (options: ConfirmationOptions) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

type ToastSubscriber = (msg: string, type: ToastType, duration?: number) => void;
const subscribers = new Set<ToastSubscriber>();

export const notifyToast = (msg: string, type: ToastType = 'info', duration?: number) => {
  subscribers.forEach((fn) => fn(msg, type, duration));
};

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmation, setConfirmation] = useState<ConfirmationOptions | null>(null);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info', duration: number = 4000) => {
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, [removeToast]);

  useEffect(() => {
    const handler: ToastSubscriber = (msg, type, duration) => {
      showToast(msg, type, duration);
    };
    subscribers.add(handler);
    return () => {
      subscribers.delete(handler);
    };
  }, [showToast]);

  const toastMethods = {
    success: (msg: string, duration?: number) => showToast(msg, 'success', duration),
    error: (msg: string, duration?: number) => showToast(msg, 'error', duration),
    info: (msg: string, duration?: number) => showToast(msg, 'info', duration),
    warning: (msg: string, duration?: number) => showToast(msg, 'warning', duration),
  };

  const requestConfirmation = useCallback((options: ConfirmationOptions) => {
    setConfirmation(options);
  }, []);

  return (
    <ToastContext.Provider
      value={{
        showToast,
        toast: toastMethods,
        requestConfirmation,
      }}
    >
      {children}

      {/* Floating Notification Stack */}
      <div
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
        aria-live="polite"
      >
        <AnimatePresence>
        {toasts.map((t) => {
          let borderClasses = 'border-outline-variant bg-surface-container-lowest text-on-surface shadow-lg';
          let icon = <Info className="w-4 h-4 text-primary shrink-0" />;

          if (t.type === 'error') {
            borderClasses = 'border-secondary/30 bg-secondary-soft text-on-secondary-soft shadow-lg';
            icon = <AlertCircle className="w-4 h-4 text-secondary shrink-0" />;
          } else if (t.type === 'success') {
            borderClasses = 'border-success/30 bg-success-container text-on-success-container shadow-lg';
            icon = <CheckCircle2 className="w-4 h-4 text-success shrink-0" />;
          } else if (t.type === 'warning') {
            borderClasses = 'border-warning/30 bg-warning-container text-on-warning-container shadow-lg';
            icon = <AlertTriangle className="w-4 h-4 text-warning shrink-0" />;
          }

          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className={`pointer-events-auto border rounded p-3.5 text-xs flex items-start gap-2.5 ${borderClasses}`}
            >
              <div className="pt-0.5">{icon}</div>
              <div className="flex-1 font-medium leading-relaxed break-words">{t.message}</div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-on-surface-variant hover:text-on-surface p-0.5 rounded transition"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
        </AnimatePresence>
      </div>

      {/* Confirmation Dialog */}
      {confirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4">
          <div className="bg-surface-container-lowest border border-outline-variant text-on-surface shadow-xl rounded max-w-md w-full p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              {confirmation.isDanger ? (
                <div className="w-7 h-7 rounded bg-secondary-soft border border-secondary/30 flex items-center justify-center text-secondary">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              ) : (
                <div className="w-7 h-7 rounded bg-primary-soft border border-outline-variant flex items-center justify-center text-primary">
                  <Info className="w-4 h-4" />
                </div>
              )}
              <h3 className="font-headline text-sm font-semibold text-on-surface tracking-tight">
                {confirmation.title || 'Confirm Action'}
              </h3>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {confirmation.message}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => {
                  const onCancel = confirmation.onCancel;
                  setConfirmation(null);
                  onCancel?.();
                }}
                className="px-3 py-1.5 rounded text-xs font-medium text-on-surface bg-surface-container-low hover:bg-surface-container border border-outline-variant transition"
              >
                {confirmation.cancelLabel || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const onConfirm = confirmation.onConfirm;
                  setConfirmation(null);
                  await onConfirm();
                }}
                className={`px-3 py-1.5 rounded text-xs font-medium transition ${
                  confirmation.isDanger
                    ? 'bg-secondary hover:opacity-90 text-white'
                    : 'bg-primary hover:bg-primary-container text-on-primary'
                }`}
              >
                {confirmation.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
