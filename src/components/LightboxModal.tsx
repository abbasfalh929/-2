import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent, MouseEvent as ReactMouseEvent } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Heart,
  MessageSquare,
  Send,
  Share2,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PhotoComment, PhotoItem } from '../types/gallery';
import { ResilientImage } from './ResilientImage';
import { formatArabicNumber } from '../data/samplePhotos';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

interface LightboxModalProps {
  photo: PhotoItem | null;
  currentIndex: number;
  totalCount: number;
  likesCount: number;
  isLiked: boolean;
  onToggleLike: (photo: PhotoItem) => void;
  onMessagePhotographer: (photo: PhotoItem) => void;
  onPromptSignIn: (reason: string) => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onDownload: (photo: PhotoItem) => void;
  onShare: (photo: PhotoItem) => Promise<void>;
  onSelectAlbum: (albumName: string) => void;
  onSelectTag: (tag: string) => void;
}

export function LightboxModal({
  photo,
  currentIndex,
  totalCount,
  likesCount,
  isLiked,
  onToggleLike,
  onMessagePhotographer,
  onPromptSignIn,
  onClose,
  onPrev,
  onNext,
  onDownload,
  onShare,
  onSelectAlbum,
  onSelectTag,
}: LightboxModalProps) {
  const { user, profile, isAdmin, isBanned } = useAuth();
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [justShared, setJustShared] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const shareTimerRef = useRef<number | null>(null);

  // Comments state connected to Supabase `comments` table
  const [comments, setComments] = useState<PhotoComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentBody, setCommentBody] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  // Reset zoom whenever the displayed photo changes
  useEffect(() => {
    setIsZoomed(false);
    setZoomOrigin({ x: 50, y: 50 });
    setJustShared(false);
    setCommentError(null);
  }, [photo?.id]);

  const fetchComments = useCallback(async (photoId: string) => {
    if (!supabase || !isSupabaseConfigured) {
      setComments([]);
      return;
    }
    setLoadingComments(true);
    const { data, error } = await supabase
      .from('comments')
      .select('id, photo_id, user_id, author_name, body, created_at')
      .eq('photo_id', photoId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setComments(data as PhotoComment[]);
    }
    setLoadingComments(false);
  }, []);

  // Load comments & subscribe to real-time updates for active photo
  useEffect(() => {
    if (!photo || !supabase || !isSupabaseConfigured) {
      setComments([]);
      return;
    }

    const activeId = photo.id;
    void fetchComments(activeId);

    const channel = supabase
      .channel(`comments-photo-${activeId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'comments',
          filter: `photo_id=eq.${activeId}`,
        },
        (payload) => {
          const incoming = payload.new as PhotoComment;
          setComments((prev) =>
            prev.some((c) => c.id === incoming.id) ? prev : [incoming, ...prev]
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'comments',
          filter: `photo_id=eq.${activeId}`,
        },
        (payload) => {
          const deletedId = (payload.old as { id?: string })?.id;
          if (deletedId) {
            setComments((prev) => prev.filter((c) => c.id !== deletedId));
          }
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [photo?.id, fetchComments]);

  // Keyboard navigation & body scroll lock
  useEffect(() => {
    if (!photo) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Escape') {
        onClose();
      } else if (!isTyping && e.key === 'ArrowRight') {
        if (totalCount > 1) onPrev();
      } else if (!isTyping && e.key === 'ArrowLeft') {
        if (totalCount > 1) onNext();
      } else if (!isTyping && (e.key === '+' || e.key === '=' || e.key === 'z')) {
        setIsZoomed((z) => !z);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (shareTimerRef.current) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, [photo, totalCount, onClose, onPrev, onNext]);

  if (!photo) return null;

  const handleStageMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!isZoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handleShareClick = async () => {
    await onShare(photo);
    setJustShared(true);
    if (shareTimerRef.current) {
      window.clearTimeout(shareTimerRef.current);
    }
    shareTimerRef.current = window.setTimeout(() => setJustShared(false), 2400);
  };

  const handleDownloadClick = () => {
    setIsDownloading(true);
    onDownload(photo);
    window.setTimeout(() => setIsDownloading(false), 800);
  };

  const handlePostComment = async (e: FormEvent) => {
    e.preventDefault();
    setCommentError(null);

    if (!user) {
      onPromptSignIn('يرجى تسجيل الدخول لإضافة تعليق على الصورة.');
      return;
    }
    if (isBanned) {
      setCommentError('حسابك محظور ولا يمكنك إضافة تعليقات.');
      return;
    }
    if (!supabase || !isSupabaseConfigured) {
      setCommentError('يتطلب التعليق تفعيل اتصال Supabase.');
      return;
    }

    const trimmed = commentBody.trim();
    if (!trimmed) return;

    setPostingComment(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          photo_id: photo.id,
          user_id: user.id,
          author_name: profile?.full_name || user.email?.split('@')[0] || 'عضو',
          body: trimmed,
        })
        .select('id, photo_id, user_id, author_name, body, created_at')
        .single();

      if (error) {
        setCommentError('تعذّر إضافة التعليق حالياً.');
      } else if (data) {
        const added = data as PhotoComment;
        setComments((prev) => (prev.some((c) => c.id === added.id) ? prev : [added, ...prev]));
        setCommentBody('');
      }
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!supabase || !user || isBanned) return;
    const { error } = await supabase.from('comments').delete().eq('id', commentId);
    if (!error) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`معاينة الصورة: ${photo.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#06090D]/95 backdrop-blur-md lg:flex-row"
    >
      {/* Left / Main Photographic Stage */}
      <div className="relative flex min-h-[42vh] flex-1 flex-col bg-[#05080C] lg:min-h-0">
        {/* Top Stage Controls Bar */}
        <div className="z-20 flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <span className="font-mono tabular-nums" dir="ltr">
              {String(currentIndex + 1).padStart(2, '0')} / {String(totalCount).padStart(2, '0')}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono text-amber-300/90" dir="ltr">
              {photo.accessionCode}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsZoomed((z) => !z)}
              aria-label={isZoomed ? 'تصغير الصورة' : 'تكبير الصورة'}
              aria-pressed={isZoomed}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-slate-100 transition-colors hover:border-amber-400/50 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {isZoomed ? (
                <>
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">تصغير</span>
                </>
              ) : (
                <>
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">تكبير 2×</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المعاينة"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-100 transition-colors hover:border-white/40 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Image Canvas with Click-to-Zoom & Pan */}
        <div
          onMouseMove={handleStageMouseMove}
          onClick={() => setIsZoomed((z) => !z)}
          className={`relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8 ${
            isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
          }`}
        >
          <div
            className="flex max-h-full max-w-full items-center justify-center transition-transform duration-200 ease-out"
            style={{
              transform: isZoomed ? 'scale(2)' : 'scale(1)',
              transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
            }}
          >
            <ResilientImage
              src={photo.imageUrl}
              alt={photo.title}
              loading="eager"
              fallbackTitle={photo.title}
              className={`max-h-[38vh] sm:max-h-[52vh] lg:max-h-[82vh] w-auto max-w-full rounded-md object-contain shadow-2xl ${
                photo.imageFilterClass ?? ''
              }`}
            />
          </div>

          {/* RTL Navigation Controls */}
          {totalCount > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPrev();
                }}
                aria-label="الصورة السابقة"
                className="absolute right-3 sm:right-5 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-950/75 text-white backdrop-blur-sm transition-colors hover:border-amber-400/70 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNext();
                }}
                aria-label="الصورة التالية"
                className="absolute left-3 sm:left-5 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-950/75 text-white backdrop-blur-sm transition-colors hover:border-amber-400/70 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Right Info, EXIF, Likes & Comments Panel */}
      <aside
        aria-label="تفاصيل الصورة وبيانات الكاميرا والتفاعل"
        className="flex max-h-[58vh] w-full flex-col overflow-y-auto border-t border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#0E1620] dark:text-slate-100 lg:max-h-none lg:w-[430px] lg:shrink-0 lg:border-t-0 lg:border-r"
      >
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          {/* Unboxed Category & Date Kicker */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-emerald-800 dark:text-amber-300">
              {photo.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{photo.date}</span>
            <span aria-hidden="true">·</span>
            <span>{photo.location}</span>
          </div>

          <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold leading-snug text-slate-950 dark:text-white text-balance">
            {photo.title}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {photo.description}
          </p>

          {/* Primary Actions: Like, Download & Share */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleLike(photo)}
              aria-pressed={isLiked}
              className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-3.5 text-sm font-semibold transition-colors ${
                isLiked
                  ? 'border-rose-500/40 bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                  : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-rose-400 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:hover:border-rose-400/60'
              }`}
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} aria-hidden="true" />
              <span className="font-mono tabular-nums">{formatArabicNumber(likesCount)}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadClick}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isDownloading ? 'جارٍ التحميل...' : 'تحميل'}</span>
            </button>

            <button
              type="button"
              onClick={handleShareClick}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:hover:border-amber-400/50"
            >
              {justShared ? (
                <>
                  <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>مشاركة</span>
                </>
              )}
            </button>
          </div>

          {/* Archival Attribution List with Direct Messaging Button */}
          <dl className="mt-6 divide-y divide-slate-200/80 border-y border-slate-200/80 text-sm dark:divide-slate-800 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">المصور</dt>
              <dd className="flex items-center gap-2.5">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {photo.photographer}
                </span>
                <button
                  type="button"
                  onClick={() => onMessagePhotographer(photo)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-700/35 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-300 dark:hover:bg-amber-400/20"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>مراسلة مباشرة</span>
                </button>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">الألبوم</dt>
              <dd>
                <button
                  type="button"
                  onClick={() => {
                    onSelectAlbum(photo.album);
                    onClose();
                  }}
                  className="font-semibold text-emerald-800 underline-offset-4 hover:underline dark:text-amber-300"
                >
                  {photo.album}
                </button>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">المشاهدات / التحميلات</dt>
              <dd className="flex items-center gap-3 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  {formatArabicNumber(photo.views)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Download className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  {formatArabicNumber(photo.downloads)}
                </span>
              </dd>
            </div>
          </dl>

          {/* Camera EXIF Technical Specification Block */}
          <div className="mt-6">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              البيانات التقنية للكاميرا (EXIF)
            </h3>

            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-200/80 pt-3 text-xs dark:border-slate-800">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">الكاميرا</dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100" dir="ltr">
                  {photo.exif.camera}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">العدسة</dt>
                <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100 truncate" dir="ltr" title={photo.exif.lens}>
                  {photo.exif.lens}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">فتحة العدسة</dt>
                <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100" dir="ltr">
                  {photo.exif.aperture}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">سرعة الغالق</dt>
                <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100" dir="ltr">
                  {photo.exif.shutterSpeed}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">حساسية الضوء</dt>
                <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100" dir="ltr">
                  {photo.exif.iso}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">الأبعاد الأصلية</dt>
                <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900 dark:text-slate-100" dir="ltr">
                  {photo.exif.dimensions}
                </dd>
              </div>
            </dl>
          </div>

          {/* Interactive Tags */}
          {photo.tags.length > 0 && (
            <div className="mt-6 border-t border-slate-200/80 pt-4 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                الوسوم الأرشيفية
              </h3>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                {photo.tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      onSelectTag(tag);
                      onClose();
                    }}
                    className="text-xs font-medium text-emerald-800 transition-colors hover:text-emerald-950 hover:underline dark:text-amber-300/90 dark:hover:text-amber-200"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Comments Section (Supabase `comments` table) */}
          <div className="mt-6 border-t border-slate-200/80 pt-5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                التعليقات ({formatArabicNumber(comments.length)})
              </h3>
            </div>

            {user && !isBanned ? (
              <form onSubmit={handlePostComment} className="mt-3 flex items-center gap-2">
                <input
                  type="text"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="أضف تعليقك على هذه اللقطة..."
                  maxLength={500}
                  className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={postingComment || !commentBody.trim()}
                  aria-label="إرسال التعليق"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-800 text-white transition-colors hover:bg-emerald-900 disabled:opacity-50 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0B1117]">
                <span className="text-slate-600 dark:text-slate-400">
                  سجّل الدخول للتفاعل وكتابة تعليقك.
                </span>
                <button
                  type="button"
                  onClick={() => onPromptSignIn('سجّل الدخول أو أنشئ حساباً للتعليق على الصور.')}
                  className="shrink-0 font-semibold text-emerald-800 hover:underline dark:text-amber-300"
                >
                  تسجيل الدخول
                </button>
              </div>
            )}

            {commentError && (
              <p className="mt-2 text-xs text-red-600 dark:text-red-400">{commentError}</p>
            )}

            <div className="mt-4 space-y-3">
              {loadingComments ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">جارٍ تحميل التعليقات...</p>
              ) : comments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  لا توجد تعليقات بعد — كن أول من يشارك انطباعه عن هذه الصورة.
                </p>
              ) : (
                comments.map((comment) => {
                  const canDelete = Boolean(
                    user && !isBanned && (comment.user_id === user.id || isAdmin)
                  );
                  return (
                    <div
                      key={comment.id}
                      className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800/80 dark:bg-[#0B1117]/70"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {comment.author_name}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            {new Date(comment.created_at).toLocaleDateString('ar-IQ', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteComment(comment.id)}
                            aria-label="حذف التعليق"
                            className="text-slate-400 transition-colors hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {comment.body}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
