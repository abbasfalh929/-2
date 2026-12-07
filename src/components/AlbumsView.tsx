import { ArrowLeft, Download, Eye, Images } from 'lucide-react';
import type { AlbumSummary } from '../types/gallery';
import { ResilientImage } from './ResilientImage';
import { formatArabicNumber } from '../data/samplePhotos';

interface AlbumsViewProps {
  albums: AlbumSummary[];
  onOpenAlbum: (albumName: string) => void;
}

export function AlbumsView({ albums, onOpenAlbum }: AlbumsViewProps) {
  if (albums.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          لا توجد ألبومات مطابقة
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          جرّب تعديل معايير البحث أو إضافة ألبوم جديد عبر زر الإضافة في الأعلى.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {albums.map((album) => {
        const previewThumbs = album.photos.slice(0, 3);
        return (
          <article
            key={album.name}
            className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-colors duration-200 hover:border-emerald-700/45 dark:border-slate-800/90 dark:bg-[#111923] dark:hover:border-amber-400/40"
          >
            <button
              type="button"
              onClick={() => onOpenAlbum(album.name)}
              className="flex flex-1 flex-col text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400"
            >
              {/* Cover Image */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-200 dark:bg-slate-900">
                <ResilientImage
                  src={album.coverPhoto.imageUrl}
                  alt={album.name}
                  fallbackTitle={album.name}
                  className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035] ${
                    album.coverPhoto.objectPositionClass ?? 'object-center'
                  } ${album.coverPhoto.imageFilterClass ?? ''}`}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent"
                />
                <div className="absolute bottom-3 right-3 flex items-center gap-1.5 text-xs font-medium text-white">
                  <Images className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span className="font-mono tabular-nums">
                    {formatArabicNumber(album.photos.length)}
                  </span>
                  <span>{album.photos.length === 1 ? 'صورة' : 'صور'}</span>
                </div>
              </div>

              {/* Miniature Preview Strip when album has multiple items */}
              {previewThumbs.length > 1 && (
                <div className="grid grid-cols-3 gap-0.5 border-b border-slate-200/80 bg-slate-200/80 dark:border-slate-800 dark:bg-slate-800">
                  {previewThumbs.map((thumb) => (
                    <div key={thumb.id} className="aspect-[16/10] overflow-hidden bg-slate-900">
                      <ResilientImage
                        src={thumb.imageUrl}
                        alt={thumb.title}
                        className={`h-full w-full object-cover ${thumb.imageFilterClass ?? ''}`}
                      />
                    </div>
                  ))}
                  {previewThumbs.length === 2 && (
                    <div className="flex items-center justify-center bg-slate-100 text-[11px] font-medium text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                      أرشيف الألبوم
                    </div>
                  )}
                </div>
              )}

              {/* Album Metadata */}
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-emerald-800 dark:text-amber-300">
                      {album.primaryCategory}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{album.latestDate}</span>
                  </div>

                  <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900 transition-colors group-hover:text-emerald-800 dark:text-slate-50 dark:group-hover:text-amber-300">
                    {album.name}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {album.location}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatArabicNumber(album.totalViews)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatArabicNumber(album.totalDownloads)}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-amber-300">
                    <span>تصفح الألبوم</span>
                    <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </button>
          </article>
        );
      })}
    </div>
  );
}
