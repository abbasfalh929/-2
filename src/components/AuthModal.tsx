import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Lock, Mail, User, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabaseClient';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'signin' | 'signup';
  promptReason?: string | null;
  allowRegistrations: boolean;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

export function AuthModal({
  isOpen,
  initialMode = 'signin',
  promptReason,
  allowRegistrations,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const { signIn, signUp, bannedNotice, clearBannedNotice } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setErrorMsg(null);
    setInfoMsg(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, initialMode, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    clearBannedNotice();

    if (!isSupabaseConfigured) {
      setErrorMsg(
        'لم يتم ضبط متغيرات Supabase البيئية (VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY) بعد.'
      );
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }

    if (mode === 'signup') {
      if (!allowRegistrations) {
        setErrorMsg('التسجيل للأعضاء الجدد متوقف حالياً من قبل إدارة الموقع.');
        return;
      }
      if (!fullName.trim() || fullName.trim().length < 2) {
        setErrorMsg('يرجى إدخال الاسم الكامل بشكل صحيح.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('يجب أن تتكون كلمة المرور من ٦ أحرف على الأقل.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (!res.ok) {
          setErrorMsg(res.error ?? 'تعذّر تسجيل الدخول.');
        } else {
          setPassword('');
          onSuccess?.('تم تسجيل الدخول بنجاح');
          onClose();
        }
      } else {
        const res = await signUp(fullName, email, password, allowRegistrations);
        if (!res.ok) {
          setErrorMsg(res.error ?? 'تعذّر إنشاء الحساب.');
        } else if (res.notice && res.notice.includes('تأكيد')) {
          setInfoMsg(res.notice);
          setPassword('');
        } else {
          setPassword('');
          onSuccess?.(res.notice ?? 'تم إنشاء الحساب وتسجيل الدخول بنجاح');
          onClose();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'signin' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white text-right text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#0E1620] dark:text-slate-100"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              {mode === 'signin' ? 'تسجيل الدخول إلى الأرشيف' : 'إنشاء حساب مصوّر / عضو'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              أرشيف صور عباس العامري
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الحساب"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0B1117]">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`h-9 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-white text-emerald-900 shadow-xs dark:bg-slate-800 dark:text-amber-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`h-9 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-white text-emerald-900 shadow-xs dark:bg-slate-800 dark:text-amber-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              إنشاء حساب جديد
            </button>
          </div>

          {/* Prompt Reason (e.g. Upload Gate or Social Action Gate) */}
          {promptReason && (
            <div className="mt-4 rounded-lg border border-amber-500/35 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
              {promptReason}
            </div>
          )}

          {/* Banned Account Notice */}
          {bannedNotice && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{bannedNotice}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{infoMsg}</span>
            </div>
          )}

          {mode === 'signup' && !allowRegistrations && (
            <div className="mt-4 rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-3 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              التسجيل للأعضاء الجدد متوقف حالياً بقرار من الإدارة. إذا كان لديك حساب مسبق، يمكنك تسجيل الدخول.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  الاسم الكامل
                </label>
                <div className="relative mt-1.5">
                  <User
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    disabled={!allowRegistrations || submitting}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: عباس العامري"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 disabled:opacity-60 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                البريد الإلكتروني
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  dir="ltr"
                  required
                  disabled={(mode === 'signup' && !allowRegistrations) || submitting}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-3 text-left text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 disabled:opacity-60 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                كلمة المرور
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type="password"
                  dir="ltr"
                  required
                  minLength={6}
                  disabled={(mode === 'signup' && !allowRegistrations) || submitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-3 text-left text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 disabled:opacity-60 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || (mode === 'signup' && !allowRegistrations)}
              className="h-11 w-full rounded-lg bg-emerald-800 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              {submitting
                ? 'جارٍ المعالجة...'
                : mode === 'signin'
                  ? 'تسجيل الدخول'
                  : 'إنشاء الحساب'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
