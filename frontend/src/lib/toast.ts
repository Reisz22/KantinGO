export type ToastVariant = "info" | "success" | "warning";

export interface ToastItem {
  id: string;
  message: string;
  title?: string;
  variant: ToastVariant;
}

interface ShowToastOptions {
  key?: string;
  title?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

type ToastListener = (toasts: ToastItem[]) => void;

const DEDUPE_WINDOW_MS = 10000;
const MAX_TOASTS = 3;

let toasts: ToastItem[] = [];
const listeners = new Set<ToastListener>();
const recentKeys = new Map<string, number>();

function emit(): void {
  listeners.forEach((listener) => listener(toasts));
}

function removeToast(id: string): void {
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
}

function pruneRecentKeys(now: number): void {
  recentKeys.forEach((timestamp, key) => {
    if (now - timestamp > DEDUPE_WINDOW_MS) {
      recentKeys.delete(key);
    }
  });
}

export function showToast(
  message: string,
  {
    key,
    title,
    variant = "info",
    durationMs = 4000,
  }: ShowToastOptions = {}
): void {
  if (typeof window === "undefined" || !message.trim()) return;

  const now = Date.now();
  const dedupeKey = key || message;
  const lastShownAt = recentKeys.get(dedupeKey);

  if (lastShownAt && now - lastShownAt < DEDUPE_WINDOW_MS) return;

  pruneRecentKeys(now);
  recentKeys.set(dedupeKey, now);

  const item: ToastItem = {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    message,
    title,
    variant,
  };

  toasts = [...toasts.slice(-(MAX_TOASTS - 1)), item];
  emit();

  window.setTimeout(() => removeToast(item.id), durationMs);
}

export function dismissToast(id: string): void {
  removeToast(id);
}

export function getToasts(): ToastItem[] {
  return toasts;
}

export function subscribeToasts(listener: ToastListener): () => void {
  listeners.add(listener);
  listener(toasts);
  return () => {
    listeners.delete(listener);
  };
}
