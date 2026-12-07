import { useEffect, useRef, useState } from 'react';
import { Bell, Megaphone } from 'lucide-react';
import type { SiteNotification } from '../types/gallery';

interface NotificationsPopoverProps {
  notifications: SiteNotification[];
}

const LAST_SEEN_KEY = 'abbas_archive_notif_seen_v1';

export function NotificationsPopover({ notifications }: NotificationsPopoverProps) {
  const [open, setOpen] = useState(false);
  const [lastSeenAt, setLastSeenAt] = useState<string>(() => {
    try {
      return window.localStorage.getItem(LAST_SEEN_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const containerRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter(
    (n) => !lastSeenAt || n.created_at > lastSeenAt
  ).length;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next && notifications.length > 0) {
        const latest = notifications[0].created_at;
        setLastSeenAt(latest);
        try {
          window.localStorage.setItem(LAST_SEEN_KEY, latest);
        } catch {
          // Ignore storage restrictions
        }
      }
      return next;
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="الإشعارات والإعلانات العامة"
        aria-expanded={open}
        title="الإشعارات العامة"
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300/80 bg-white/80 text-slate-700 transition-colors duration-150 hover:border-slate-400 hover:text-slate-950 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-amber-400/50 dark:hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400"
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -left-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-emerald-800 px-1 font-mono text-[10px] font-bold text-white tabular-nums dark:bg-amber-500 dark:text-slate-950">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="قائمة الإشعارات العامة"
          className="absolute left-0 top-12 z-50 w-80 sm:w-96 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0E1620]"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
              الإشعارات والإعلانات العامة
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {notifications.length}
            </span>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                لا توجد إشعارات عامة منشورة حالياً.
              </div>
            ) : (
              notifications.map((item) => (
                <div key={item.id} className="p-4 text-right">
                  <div className="flex items-start gap-2.5">
                    <Megaphone
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800 dark:text-amber-300"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.message}
                      </p>
                      <p className="mt-1.5 font-mono text-[10px] text-slate-400 tabular-nums">
                        {new Date(item.created_at).toLocaleDateString('ar-IQ', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
