import {
  LogIn,
  LogOut,
  Mail,
  Moon,
  Plus,
  Shield,
  Sun,
} from 'lucide-react';
import type { AppSection, SiteNotification, ViewMode } from '../types/gallery';
import { PWAInstallButton } from './PWAInstallButton';
import { NotificationsPopover } from './NotificationsPopover';
import { useAuth } from '../hooks/useAuth';

interface HeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  appSection: AppSection;
  viewMode: ViewMode;
  onNavigateView: (mode: ViewMode) => void;
  onScrollToHero: () => void;
  onOpenUpload: () => void;
  onOpenAuth: () => void;
  onOpenInbox: () => void;
  onOpenAdmin: () => void;
  unreadMessagesCount: number;
  notifications: SiteNotification[];
}

export function Header({
  isDark,
  onToggleTheme,
  appSection,
  viewMode,
  onNavigateView,
  onScrollToHero,
  onOpenUpload,
  onOpenAuth,
  onOpenInbox,
  onOpenAdmin,
  unreadMessagesCount,
  notifications,
}: HeaderProps) {
  const { user, profile, isAdmin, isBanned, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-200/90 bg-[#F7F6F2]/92 backdrop-blur-md transition-colors duration-200 dark:border-slate-800/80 dark:bg-[#0B1117]/92">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:gap-6 lg:px-10">
        {/* Zone 1: Brand Wordmark & Concise Tagline */}
        <button
          type="button"
          onClick={onScrollToHero}
          className="group flex min-w-0 shrink-0 items-center gap-2.5 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400 rounded-md"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-amber-700/35 bg-emerald-950 text-amber-300 dark:border-amber-400/35 dark:bg-emerald-950/90 dark:text-amber-300"
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-none stroke-current" strokeWidth="1.7">
              <path d="M12 3.2L19.2 9.5V19.5H4.8V9.5L12 3.2Z" />
              <circle cx="12" cy="13.2" r="3" />
            </svg>
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="font-display text-sm sm:text-base md:text-lg font-bold tracking-tight whitespace-nowrap text-slate-900 dark:text-slate-50 transition-colors">
              <span className="text-emerald-900 dark:text-amber-300">أرشيف صور</span>{' '}
              <span className="text-slate-900 dark:text-white">عباس العامري</span>
            </span>
            <span className="mt-0.5 truncate max-w-[160px] sm:max-w-none font-sans text-[11px] sm:text-xs font-normal tracking-normal text-slate-500 dark:text-amber-200/75">
              التصوير الفوتوغرافي والجوي والوثائقي
            </span>
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <button
            type="button"
            onClick={onScrollToHero}
            className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-emerald-800 dark:hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400 rounded"
          >
            الأبرز
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('photos')}
            className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400 ${
              appSection === 'gallery' && viewMode === 'photos'
                ? 'border-emerald-700 text-slate-950 dark:border-amber-400 dark:text-white'
                : 'border-transparent hover:text-emerald-800 dark:hover:text-amber-300'
            }`}
          >
            معرض الصور
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('albums')}
            className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400 ${
              appSection === 'gallery' && viewMode === 'albums'
                ? 'border-emerald-700 text-slate-950 dark:border-amber-400 dark:text-white'
                : 'border-transparent hover:text-emerald-800 dark:hover:text-amber-300'
            }`}
          >
            الألبومات
          </button>
        </nav>

        {/* Zone 3: Notifications, Inbox, Admin, Auth, Theme & Upload CTA */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="hidden xl:block">
            <PWAInstallButton />
          </div>

          {/* Public Notifications Bell */}
          <NotificationsPopover notifications={notifications} />

          {/* Direct Messages Inbox (Authenticated non-banned users) */}
          {user && !isBanned && (
            <button
              type="button"
              onClick={onOpenInbox}
              aria-label="صندوق الرسائل المباشرة"
              title="صندوق الرسائل"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300/80 bg-white/80 text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-amber-400/50 dark:hover:text-amber-300"
            >
              <Mail className="h-4.5 w-4.5" />
              {unreadMessagesCount > 0 && (
                <span className="absolute -top-1 -left-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-emerald-800 px-1 font-mono text-[10px] font-bold text-white tabular-nums dark:bg-amber-500 dark:text-slate-950">
                  {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                </span>
              )}
            </button>
          )}

          {/* Admin Panel Button — Strictly Exclusive to role === 'admin' */}
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 text-xs sm:text-sm font-semibold transition-colors ${
                appSection === 'admin'
                  ? 'border-amber-500 bg-amber-500 text-slate-950'
                  : 'border-amber-600/40 bg-amber-50 text-amber-950 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300 dark:hover:bg-amber-400/25'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">لوحة الأدمن</span>
            </button>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
            title={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300/80 bg-white/80 text-slate-700 transition-colors duration-150 hover:border-slate-400 hover:text-slate-950 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-amber-400/50 dark:hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400"
          >
            {isDark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          {/* Sign In / Signed-In Account Trigger */}
          {user && !isBanned ? (
            <button
              type="button"
              onClick={() => void signOut()}
              title={`تسجيل الخروج (${profile?.full_name || user.email || ''})`}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300/80 bg-white/80 px-2.5 sm:px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-red-300 hover:text-red-700 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-red-500/40 dark:hover:text-red-300"
            >
              <span className="hidden md:inline max-w-[110px] truncate">
                {profile?.full_name || user.email?.split('@')[0]}
              </span>
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300/80 bg-white/80 px-3 text-xs sm:text-sm font-semibold text-slate-800 transition-colors hover:border-emerald-700/50 hover:text-emerald-900 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:border-amber-400/50 dark:hover:text-amber-300"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">دخول</span>
            </button>
          )}

          {/* Primary Upload CTA (Gated by Auth) */}
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-emerald-800 px-3 sm:px-3.5 text-xs sm:text-sm font-semibold text-white transition-colors duration-150 hover:bg-emerald-900 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 dark:focus-visible:ring-amber-400 dark:focus-visible:ring-offset-[#0B1117]"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">إضافة صورة</span>
          </button>
        </div>
      </div>
    </header>
  );
}
