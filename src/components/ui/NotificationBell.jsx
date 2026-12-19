import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Bell, AlertTriangle, Clock, ShieldCheck, CheckCheck, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AuthContext';
import { buildNotifications } from '../../utils/notifications';
import { Badge } from './Badge';

/**
 * Header notification center aggregating live overdue conclusions, plan conflicts, and urgent tasks.
 */
export default function NotificationBell({ onNavigate }) {
  const { conclusions, plans, bulletinTasks, petitions } = useApp();
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => new Set());
  const containerRef = useRef(null);

  const notifications = useMemo(
    () => buildNotifications({ conclusions, plans, bulletinTasks, petitions }),
    [conclusions, plans, bulletinTasks, petitions]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.has(n.id)).length,
    [notifications, readIds]
  );

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const markAllRead = () => {
    setReadIds(new Set(notifications.map((n) => n.id)));
  };

  const handleOpenItem = (item) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(item.id);
      return next;
    });
    setOpen(false);
    onNavigate?.(item.targetTab, item.targetId);
  };

  const getIcon = (severity) => {
    if (severity === 'danger') return AlertTriangle;
    if (severity === 'warning') return Clock;
    return ShieldCheck;
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={`Thông báo điều hành (${unreadCount} chưa đọc)`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((prev) => !prev)}
        className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
          open
            ? 'bg-brand-soft border-brand-border text-brand-ink'
            : 'bg-surface border-line text-ink-secondary hover:text-ink hover:border-line-strong'
        }`}
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-danger-strong text-white text-[10px] font-bold font-mono flex items-center justify-center ring-2 ring-surface tabular-nums"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Trung tâm thông báo"
          className="fixed inset-x-3 top-[66px] sm:inset-x-auto sm:left-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2.5 sm:w-[360px] rounded-2xl bg-surface shadow-[0_22px_52px_-10px_rgba(8,18,16,0.24),0_6px_16px_-4px_rgba(8,18,16,0.08)] ring-1 ring-ink/[0.08] z-40 overflow-hidden animate-popover"
        >
          <div className="px-4 py-3 border-b border-line-subtle bg-surface-subtle flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-ink">Cảnh báo &amp; Thông báo</span>
              <Badge tone={unreadCount > 0 ? 'danger' : 'neutral'}>
                {unreadCount} mới
              </Badge>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-ink hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Đã đọc hết
              </button>
            )}
          </div>

          <div className="max-h-[min(380px,calc(100dvh-9.5rem))] overflow-y-auto divide-y divide-line-subtle">
            {notifications.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs text-ink-muted">
                Không có cảnh báo nào cần xử lý ngay.
              </div>
            ) : (
              notifications.map((item) => {
                const isRead = readIds.has(item.id);
                const Icon = getIcon(item.severity);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className={`w-full text-left px-4 py-3 transition-colors flex items-start gap-3 cursor-pointer hover:bg-surface-subtle ${
                      isRead ? 'opacity-70' : 'bg-surface'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        item.severity === 'danger'
                          ? 'bg-danger-soft text-danger-strong'
                          : item.severity === 'warning'
                          ? 'bg-warning-soft text-warning-ink'
                          : 'bg-brand-soft text-brand-ink'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-ink-muted truncate">
                          {item.category}
                        </span>
                        <span className="font-mono text-[10.5px] text-ink-muted shrink-0">
                          {item.meta}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-ink leading-snug">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-ink-secondary line-clamp-1">
                        {item.detail}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-ink-muted shrink-0 mt-2" aria-hidden="true" />
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
