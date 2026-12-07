import { Download, Eye, Heart, MessageSquare, RotateCcw } from 'lucide-react';
import type { PhotoItem } from '../types/gallery';
import { ResilientImage } from './ResilientImage';
import { formatArabicNumber } from '../data/samplePhotos';

interface PhotoGridProps {
  photos: PhotoItem[];
  likesCountMap: Record<string, number>;
  likedPhotoIds: Set<string>;
  onToggleLike: (photo: PhotoItem) => void;
  onMessagePhotographer: (photo: PhotoItem) => void;
  onOpenPhoto: (photo: PhotoItem) => void;
  onQuickDownload: (photo: PhotoItem) => void;
  onResetFilters: () => void;
}

export function PhotoGrid({
  photos,
  likesCountMap,
  likedPhotoIds,
  onToggleLike,
  onMessagePhotographer,
  onOpenPhoto,
  onQuickDownload,
  onResetFilters,
}: PhotoGridProps) {
  if (photos.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          لم يتم العثور على صور مطابقة
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          جرّب تعديل كلمات البحث أو اختيار تصنيف آخر لعرض كامل الأرشيف الفوتوغرافي.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>إعادة تعيين الفلاتر</span>
        </button>
      </div>
    );
  }

  return (
    <div className="columns-1 gap-6 sm:columns-2 lg:columns-3 xl:columns-4">
      {photos.map((photo) => {
        const likesCount = likesCountMap[photo.id] ?? photo.likesCount ?? 0;
        const isLiked = likedPhotoIds.has(photo.id);

        return (
          <article
            key={photo.id}
            className="group mb-6 break-inside-avoid overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-colors duration-200 hover:border-emerald-700/40 dark:border-slate-800/90 dark:bg-[#111923] dark:hover:border-amber-400/35"
          >
            {/* Media Frame */}
            <div className="relative overflow-hidden bg-slate-200 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => onOpenPhoto(photo)}
                aria-label={`معاينة الصورة: ${photo.title}`}
                className="block w-full text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400"
              >
                <div className={`w-full overflow-hidden ${photo.aspectClass ?? 'aspect-[4/3]'}`}>
                  <ResilientImage
                    src={photo.imageUrl}
                    alt={photo.title}
                    fallbackTitle={photo.title}
                    className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035] ${
                      photo.objectPositionClass ?? 'object-center'
                    } ${photo.imageFilterClass ?? ''}`}
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                />
              </button>

              {/* Hover Quick Download Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickDownload(photo);
                }}
                aria-label={`تحميل ${photo.title}`}
                title="تحميل الصورة"
                className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-slate-950/75 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 hover:bg-emerald-800 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>

            {/* Unboxed Institutional Metadata Body */}
            <div className="p-4">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-emerald-800 dark:text-amber-300/95">
                  {photo.category}
                </span>
                <span aria-hidden="true">·</span>
                <span>{photo.date}</span>
              </div>

              <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-slate-900 dark:text-slate-50">
                <button
                  type="button"
                  onClick={() => onOpenPhoto(photo)}
                  className="text-right transition-colors hover:text-emerald-800 dark:hover:text-amber-300 focus-visible:outline-none focus-visible:underline"
                >
                  {photo.title}
                </button>
              </h3>

              {/* Photographer + Direct Message Trigger */}
              <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                  {photo.photographer}
                </span>
                <button
                  type="button"
                  onClick={() => onMessagePhotographer(photo)}
                  title={`مراسلة مباشرة مع ${photo.photographer}`}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-medium text-emerald-800 transition-colors hover:underline dark:text-amber-300"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>مراسلة مباشرة</span>
                </button>
              </div>

              {/* Live Like Button + Views / Downloads Footer */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
                <button
                  type="button"
                  onClick={() => onToggleLike(photo)}
                  aria-pressed={isLiked}
                  aria-label={isLiked ? 'إلغاء الإعجاب بالصورة' : 'الإعجاب بالصورة'}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono tabular-nums transition-colors ${
                    isLiked
                      ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-rose-400'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{formatArabicNumber(likesCount)}</span>
                </button>

                <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1" title="عدد المشاهدات">
                    <Eye className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                    {formatArabicNumber(photo.views)}
                  </span>
                  <span className="inline-flex items-center gap-1" title="عدد التحميلات">
                    <Download className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                    {formatArabicNumber(photo.downloads)}
                  </span>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
