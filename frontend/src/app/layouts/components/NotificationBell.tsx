import { useEffect, useState } from "react";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../../feature/schedules/service";

import type { NotificationItem } from "../../../feature/schedules/types";

export const NotificationBell = () => {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read,
  ).length;

  const loadNotifications = async () => {
    setLoading(true);

    try {
      const response = await getNotifications();
      setNotifications(response);
    } catch {
      // O restante do cabeçalho continua funcionando
      // mesmo quando as notificações não puderem ser carregadas.
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const handleOpen = () => {
    const nextOpen = !open;
    setOpen(nextOpen);

    if (nextOpen) {
      void loadNotifications();
    }
  };

  const handleNotificationClick = async (
    notification: NotificationItem,
  ) => {
    if (!notification.is_read) {
      try {
        await markNotificationAsRead(notification.id);

        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id
              ? { ...item, is_read: true, read_at: new Date().toISOString() }
              : item,
          ),
        );
      } catch {
        // A navegação não depende da atualização de leitura.
      }
    }

    setOpen(false);
    navigate(`/escalas/${notification.occurrence}`);
  };

  const handleMarkAllRead = async () => {
    setSaving(true);

    try {
      await markAllNotificationsAsRead();

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          is_read: true,
          read_at: item.read_at ?? new Date().toISOString(),
        })),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleOpen}
        className="relative rounded-xl p-2.5 text-muted transition hover:bg-sidebar hover:text-foreground"
        aria-label="Notificações"
        aria-expanded={open}
      >
        <Bell size={20} />

        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
          <header className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Notificações
              </h3>
              <p className="text-xs text-muted">
                {unreadCount} não lida(s)
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                disabled={saving}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <CheckCheck size={14} />
                )}
                Marcar todas como lidas
              </button>
            )}
          </header>

          <div className="max-h-[420px] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center gap-2 p-8 text-sm text-muted">
                <Loader2 size={17} className="animate-spin" />
                Carregando...
              </div>
            ) : notifications.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted">
                Você não possui notificações.
              </p>
            ) : (
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() =>
                    void handleNotificationClick(notification)
                  }
                  className={`w-full border-b border-border px-4 py-3 text-left transition hover:bg-background ${
                    notification.is_read ? "" : "bg-primary/5"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {!notification.is_read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">
                        {notification.title}
                      </p>

                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {notification.message}
                      </p>

                      <p className="mt-2 text-[11px] text-muted">
                        {new Date(
                          notification.created_at,
                        ).toLocaleString("pt-BR")}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};