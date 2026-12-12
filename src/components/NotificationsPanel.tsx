import React from 'react';
import { AlertOctagon, Bell, Check, CheckCircle2, Clock, Wrench, X } from 'lucide-react';
import type { AppNotification } from '../types/cleancanteen';
import { formatRelativeTime } from './StatusBadges';

interface NotificationsPanelProps {
  open: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSelectComplaint: (complaintId: string) => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({
  open,
  onClose,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onSelectComplaint,
}) => {
  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full flex flex-col border-l border-slate-200 dark:border-slate-800 shadow-2xl">
        <header className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#0F766E] dark:text-[#14B8A6]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#1E293B] dark:text-white">
                Notifications
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:bg-teal-50 dark:hover:bg-teal-950/60 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
          {notifications.length === 0 ? (
            <div className="my-auto py-12 text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                <Bell className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-[#1E293B] dark:text-slate-200">
                No notifications yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Real-time alerts appear here when hygiene reports are submitted, assigned, or resolved.
              </p>
            </div>
          ) : (
            notifications.map((n) => {
              const Icon =
                n.type === 'critical'
                  ? AlertOctagon
                  : n.type === 'resolved'
                    ? CheckCircle2
                    : n.type === 'in_progress'
                      ? Wrench
                      : Clock;
              const iconColor =
                n.type === 'critical'
                  ? 'text-[#DC2626] bg-red-50 dark:bg-red-950/60'
                  : n.type === 'resolved'
                    ? 'text-[#16A34A] bg-green-50 dark:bg-green-950/60'
                    : n.type === 'in_progress'
                      ? 'text-[#0F766E] bg-teal-50 dark:bg-teal-950/60'
                      : 'text-[#F59E0B] bg-amber-50 dark:bg-amber-950/60';

              return (
                <button
                  key={n.notificationId}
                  type="button"
                  onClick={() => {
                    if (!n.isRead) onMarkRead(n.notificationId);
                    onSelectComplaint(n.complaintId);
                    onClose();
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                    n.isRead
                      ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-80'
                      : 'bg-teal-50/40 dark:bg-teal-950/20 border-[#0F766E]/30 dark:border-[#14B8A6]/30 shadow-xs'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconColor}`}>
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1E293B] dark:text-slate-100 truncate">
                        {n.title}
                      </span>
                      <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {formatRelativeTime(n.createdAtMs)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      {n.message}
                    </p>
                    <p className="font-mono text-[11px] text-[#0F766E] dark:text-[#14B8A6] mt-1 tabular-nums">
                      #{n.complaintId}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
