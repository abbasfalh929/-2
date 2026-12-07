import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-amber-200 shadow-xl dark:bg-[#131E2A]"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
      <span>وضع عدم الاتصال — يتم استخدام النسخة المحفوظة محلياً</span>
    </div>
  );
}
