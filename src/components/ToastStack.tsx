import React from 'react';
import { X } from 'lucide-react';
import type { ToastMessage } from '../types/soil';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2"
      aria-live="polite"
      role="status"
    >
      {toasts.map((toast) => {
        const borderClass =
          toast.tone === 'error'
            ? 'border-[#991b1b]/40'
            : toast.tone === 'warning'
              ? 'border-[#9a6511]/40'
              : 'border-[#1f5a38]/35';

        return (
          <div
            key={toast.id}
            className={`flex items-start justify-between gap-3 rounded-lg border bg-white px-3.5 py-2.5 text-xs text-[#1a211b] shadow-lg ${borderClass}`}
          >
            <span className="leading-relaxed">{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded p-0.5 text-[#667067] transition-colors hover:bg-[#eeece6] hover:text-[#1a211b]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
