import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { DEFAULT_GEMINI_MODEL } from '../services/ai/config';

export function GoldStar({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`text-[#C6A76B] shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="M12 1.5l2.1 7.4 7.4 2.1-7.4 2.1L12 20.5l-2.1-7.4-7.4-2.1 7.4-2.1L12 1.5z" />
    </svg>
  );
}

export interface ToastItem {
  id: string;
  message: string;
  kind: 'success' | 'error' | 'info';
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg border text-sm transition-all ${
            t.kind === 'success'
              ? 'bg-[#254D3C] text-[#FAF8F2] border-[#254D3C]'
              : t.kind === 'error'
                ? 'bg-[#782F40] text-[#FAF8F2] border-[#782F40]'
                : 'bg-[#FAF8F2] text-[#252525] border-[#C6A76B]/60'
          }`}
        >
          {t.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#C6A76B]" />
          ) : t.kind === 'error' ? (
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-[#FAF8F2]" />
          ) : (
            <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#254D3C]" />
          )}
          <span className="flex-1 leading-snug">{t.message}</span>
          <button
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 transition-opacity shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#252525]/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl max-w-md w-full p-6 shadow-xl">
        <h3 id="confirm-dialog-title" className="font-display text-xl text-[#252525] mb-2">
          {title}
        </h3>
        <p className="text-sm text-[#252525]/75 leading-relaxed mb-6">{message}</p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#252525]/80 hover:text-[#252525] rounded-lg border border-[#D7CEC0] hover:bg-[#EDE6DA]/60 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              destructive
                ? 'bg-[#782F40] text-[#FAF8F2] hover:bg-[#612432]'
                : 'bg-[#254D3C] text-[#FAF8F2] hover:bg-[#1D3D30]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function DemoModeBanner({
  reason,
  providerLabel = `Gemini (${DEFAULT_GEMINI_MODEL})`,
}: {
  reason?: string;
  providerLabel?: string;
}) {
  return (
    <div
      className="rounded-xl bg-[#EDE6DA]/85 border border-[#C6A76B]/70 px-4 py-3 text-sm text-[#252525] flex items-start gap-3"
      role="status"
    >
      <Info className="w-4 h-4 text-[#782F40] mt-0.5 shrink-0" />
      <div className="leading-relaxed min-w-0 flex-1">
        <p className="font-semibold text-[#782F40]">Demo mode — sample output</p>
        {reason && (
          <p className="mt-1 rounded-md bg-[#FAF8F2] border border-[#782F40]/25 px-2.5 py-1.5 text-xs text-[#782F40] font-medium break-words">
            Upstream error ({providerLabel}): {reason}
          </p>
        )}
        <p className="text-[#252525]/80 text-xs mt-1.5">
          {!reason && `Live ${providerLabel} generation is currently unavailable. `}
          This output is compiled directly from your submitted memories and is fully editable. Check your server
          configuration for{' '}
          <code className="bg-[#FAF8F2] px-1.5 py-0.5 rounded text-[11px]">GEMINI_API_KEY</code> /{' '}
          <code className="bg-[#FAF8F2] px-1.5 py-0.5 rounded text-[11px]">GEMINI_MODEL</code> (or{' '}
          <code className="bg-[#FAF8F2] px-1.5 py-0.5 rounded text-[11px]">NEBIUS_API_KEY</code>).
        </p>
      </div>
    </div>
  );
}

export function EditorialModal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#252525]/50 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`bg-[#FAF8F2] border border-[#EDE6DA] rounded-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#EDE6DA] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-2xl text-[#252525] leading-tight truncate">{title}</h2>
            {subtitle && <p className="text-sm text-[#252525]/65 mt-1">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#252525]/70 hover:bg-[#EDE6DA] hover:text-[#252525] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}
