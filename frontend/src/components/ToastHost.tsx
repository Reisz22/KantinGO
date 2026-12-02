import { useEffect, useState } from "react";
import { AlertTriangle, Bell, CheckCircle2, Info, X } from "lucide-react";
import {
  dismissToast,
  subscribeToasts,
  type ToastItem,
  type ToastVariant,
} from "../lib/toast";

const ICONS: Record<ToastVariant, typeof Info> = {
  info: Bell,
  success: CheckCircle2,
  warning: AlertTriangle,
};

const STYLES: Record<ToastVariant, string> = {
  info: "border-blue-200 bg-white text-navy",
  success: "border-emerald-200 bg-white text-navy",
  warning: "border-amber-200 bg-white text-navy",
};

const ICON_STYLES: Record<ToastVariant, string> = {
  info: "bg-blue-50 text-primary",
  success: "bg-emerald-50 text-emerald-600",
  warning: "bg-amber-50 text-amber-600",
};

export default function ToastHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => subscribeToasts(setToasts), []);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed inset-x-4 bottom-20 md:bottom-6 md:left-auto md:right-6 z-[100] flex flex-col items-center md:items-end gap-2 pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const Icon = ICONS[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto w-full max-w-sm rounded-2xl border shadow-lg shadow-navy/10 px-4 py-3 flex items-start gap-3 animate-fadeIn ${STYLES[toast.variant]}`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${ICON_STYLES[toast.variant]}`}
            >
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              {toast.title && (
                <p className="text-xs font-bold leading-tight">{toast.title}</p>
              )}
              <p className="text-xs leading-relaxed text-navy/75">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-navy/40 hover:text-navy transition-colors cursor-pointer shrink-0"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
