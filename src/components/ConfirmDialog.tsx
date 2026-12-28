import { useEffect } from 'react';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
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
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="kof-card w-full max-w-sm rounded-2xl p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                tone === 'danger'
                  ? 'border-[#E04038]/50 bg-[#E04038]/15 text-[#FF7B74]'
                  : 'border-[#D4A843]/50 bg-[#D4A843]/15 text-[#FFE39A]'
              }`}
            >
              {tone === 'danger' ? (
                <AlertTriangle className="h-4.5 w-4.5" />
              ) : (
                <HelpCircle className="h-4.5 w-4.5" />
              )}
            </span>
            <div>
              <h3 className="text-sm font-black text-[#F4F0E8]">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#98A2B3]">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-[#7D8798] transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="kof-btn-surface rounded-xl px-3.5 py-2 text-xs font-bold text-[#CBD5E1]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              tone === 'danger'
                ? 'rounded-xl border border-[#FF7B74]/50 bg-gradient-to-r from-[#E04038] to-[#B91C1C] px-4 py-2 text-xs font-black text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_20px_-8px_rgba(224,64,56,0.75)] transition hover:brightness-110 active:scale-95'
                : 'kof-btn-primary rounded-xl px-4 py-2 text-xs'
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
