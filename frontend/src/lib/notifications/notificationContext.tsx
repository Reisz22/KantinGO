import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { AppNotification } from "./types";
import { notificationsApi } from "../api";
import {
  AUTH_CHANGED_EVENT,
  isAuthenticated,
  isMockMode,
} from "../auth";
import {
  AUTO_REFRESH_BACKGROUND_MS,
  useAutoRefresh,
} from "../useAutoRefresh";
import { showToast } from "../toast";

const STORAGE_KEY = "kantingo_notifications_v1";
const SETTINGS_KEY = "kantingo_settings_v1";

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  addNotification: (n: Omit<AppNotification, "id" | "sudahDibaca">) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined
);

function loadFromStorage(): AppNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadFromStorage()
  );
  const knownIdsRef = useRef<Set<string> | null>(null);
  const refreshLockRef = useRef(false);

  const refreshNotifications = useCallback(async () => {
    if (isMockMode() || !isAuthenticated() || refreshLockRef.current) return;

    refreshLockRef.current = true;
    try {
      const remote = await notificationsApi.list();
      const knownIds = knownIdsRef.current;

      if (knownIds) {
        const newUnread = remote.find(
          (item) => !item.sudahDibaca && !knownIds.has(item.id)
        );

        if (newUnread && newUnread.jenis !== "siap" && newUnread.jenis !== "diterima") {
          showToast(newUnread.pesan, {
            key: `notif:${newUnread.id}`,
            title: newUnread.judul,
            variant: "info",
          });
        }
      }

      knownIdsRef.current = new Set(remote.map((item) => item.id));
      setNotifications(remote);
    } catch {
      // Silent background sync.
    } finally {
      refreshLockRef.current = false;
    }
  }, []);

  useAutoRefresh(refreshNotifications, {
    intervalMs: AUTO_REFRESH_BACKGROUND_MS,
  });

  useEffect(() => {
    const handleAuthChanged = () => {
      knownIdsRef.current = null;
      void refreshNotifications();
    };

    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
    };
  }, [refreshNotifications]);

  // Persist to localStorage on every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
    } catch {
      // ignore
    }
  }, [notifications]);

  // Sinkronisasi otomatis saat addNotificationToStorage dipanggil di dokumen yang sama atau tab lain
  useEffect(() => {
    const handleSync = () => {
      setNotifications(loadFromStorage());
    };
    window.addEventListener("kantingo_notifications_change", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("kantingo_notifications_change", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.sudahDibaca).length;

  const addNotification = useCallback(
    (n: Omit<AppNotification, "id" | "sudahDibaca">) => {
      try {
        const settingsRaw = localStorage.getItem(SETTINGS_KEY);
        if (settingsRaw) {
          const s = JSON.parse(settingsRaw);
          if (s.notifikasiPesanan === false) return;
        }
      } catch {
        // ignore
      }

      setNotifications((prev) => {
        // Avoid duplicate by orderId+jenis
        if (prev.some((x) => x.orderId === n.orderId && x.jenis === n.jenis)) {
          return prev;
        }
        const newNotif: AppNotification = {
          ...n,
          id: Date.now().toString(36),
          sudahDibaca: false,
        };
        return [newNotif, ...prev];
      });
    },
    []
  );

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, sudahDibaca: true } : n))
    );
    if (!isMockMode() && isAuthenticated()) {
      notificationsApi.markAsRead(id).catch(() => {});
    }
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, sudahDibaca: true })));
    if (!isMockMode() && isAuthenticated()) {
      notificationsApi.markAllAsRead().catch(() => {});
    }
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        addNotification,
        markAsRead,
        markAllAsRead,
        clearAll,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = (): NotificationContextValue => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error(
      "useNotifications must be used within a NotificationProvider"
    );
  }
  return ctx;
};

/**
 * Standalone helper to add a notification directly to localStorage.
 * Called from orderContext to avoid circular dependency.
 * Respects the `notifikasiPesanan` setting from kantingo_settings_v1.
 */
export function addNotificationToStorage(
  n: Omit<AppNotification, "id" | "sudahDibaca">
): void {
  try {
    // Check settings
    const settingsRaw = localStorage.getItem(SETTINGS_KEY);
    if (settingsRaw) {
      const settings = JSON.parse(settingsRaw);
      if (settings.notifikasiPesanan === false) return;
    }

    // Load current notifications
    const raw = localStorage.getItem(STORAGE_KEY);
    const current: AppNotification[] = raw ? JSON.parse(raw) : [];

    // Check for duplicate orderId+jenis
    if (current.some((x) => x.orderId === n.orderId && x.jenis === n.jenis)) {
      return;
    }

    const newNotif: AppNotification = {
      ...n,
      id: Date.now().toString(36),
      sudahDibaca: false,
    };

    const updated = [newNotif, ...current];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    // Beritahukan context di tab/window yang sama agar langsung ter-render
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("kantingo_notifications_change"));
    }
  } catch {
    // ignore
  }
}
