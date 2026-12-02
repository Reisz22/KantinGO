import { useCallback, useEffect, useRef } from "react";

export const AUTO_REFRESH_CRITICAL_MS = 5000;
export const AUTO_REFRESH_NORMAL_MS = 15000;
export const AUTO_REFRESH_BACKGROUND_MS = 20000;

interface UseAutoRefreshOptions {
  enabled?: boolean;
  intervalMs?: number;
  runOnMount?: boolean;
  refreshOnFocus?: boolean;
}

/**
 * Lightweight adaptive polling for serverless-friendly auto updates.
 *
 * - Stops completely while the tab is hidden.
 * - Refreshes immediately when the tab becomes visible or focused.
 * - Never overlaps requests (in-flight lock).
 * - Uses setTimeout after each completed call so slow requests do not stack.
 */
export function useAutoRefresh(
  callback: () => void | Promise<void>,
  {
    enabled = true,
    intervalMs = AUTO_REFRESH_NORMAL_MS,
    runOnMount = true,
    refreshOnFocus = true,
  }: UseAutoRefreshOptions = {}
): void {
  const callbackRef = useRef(callback);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);

  callbackRef.current = callback;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const run = useCallback(async () => {
    if (!enabled || !mountedRef.current) return;
    if (
      typeof document !== "undefined" &&
      document.visibilityState !== "visible"
    ) {
      return;
    }
    if (inFlightRef.current) return;

    inFlightRef.current = true;
    try {
      await callbackRef.current();
    } catch {
      // Background refresh must stay silent; pages handle their own errors.
    } finally {
      inFlightRef.current = false;
    }
  }, [enabled]);

  const schedule = useCallback(() => {
    clearTimer();

    if (!enabled || !mountedRef.current) return;
    if (
      typeof document !== "undefined" &&
      document.visibilityState !== "visible"
    ) {
      return;
    }

    timerRef.current = setTimeout(async () => {
      await run();
      schedule();
    }, Math.max(1000, intervalMs));
  }, [clearTimer, enabled, intervalMs, run]);

  useEffect(() => {
    mountedRef.current = true;

    if (!enabled) {
      clearTimer();
      return;
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void run();
        schedule();
      } else {
        clearTimer();
      }
    };

    const handleFocus = () => {
      if (!refreshOnFocus || document.visibilityState !== "visible") return;
      void run();
      schedule();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    if (runOnMount) {
      void run();
    }
    schedule();

    return () => {
      mountedRef.current = false;
      clearTimer();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [
    clearTimer,
    enabled,
    intervalMs,
    refreshOnFocus,
    run,
    runOnMount,
    schedule,
  ]);
}
