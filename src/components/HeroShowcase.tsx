import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Maximize2 } from 'lucide-react';
import type { PhotoItem } from '../types/gallery';
import { ResilientImage } from './ResilientImage';
import { formatArabicNumber } from '../data/samplePhotos';

interface HeroShowcaseProps {
  featuredPhotos: PhotoItem[];
  onQuickView: (photo: PhotoItem) => void;
  onSelectAlbum: (albumName: string) => void;
}

export function HeroShowcase({
  featuredPhotos,
  onQuickView,
  onSelectAlbum,
}: HeroShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const safeIndex = featuredPhotos.length > 0 ? activeIndex % featuredPhotos.length : 0;
  const activePhoto = featuredPhotos[safeIndex];

  useEffect(() => {
    if (featuredPhotos.length <= 1 || isPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featuredPhotos.length);
    }, 6500);

    return () => window.clearInterval(timer);
  }, [featuredPhotos.length, isPaused]);

  if (!activePhoto) return null;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + featuredPhotos.length) % featuredPhotos.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % featuredPhotos.length);
  };

  return (
    <section
      id="featured-showcase"
      aria-label="المختارات الأرشيفية المميزة"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative border-b border-slate-200 dark:border-slate-800/80 bg-slate-950"
    >
      {/* Main Full-Bleed Showcase Viewport */}
      <div className="relative h-[460px] sm:h-[520px] lg:h-[580px] w-full overflow-hidden">
        {featuredPhotos.map((photo, idx) => {
          const isCurrent = idx === safeIndex;
          return (
            <div
              key={photo.id}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <ResilientImage
                src={photo.imageUrl}
                alt={photo.title}
                loading={idx === 0 ? 'eager' : 'lazy'}
                className={`h-full w-full object-cover ${photo.objectPositionClass ?? 'object-center'} ${photo.imageFilterClass ?? ''}`}
              />
              {/* Measured Multi-Stop Scrim for Guaranteed WCAG AA Contrast */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#070B10]/95 via-[#070B10]/45 to-[#070B10]/20"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-l from-[#070B10]/85 via-[#070B10]/30 to-transparent"
              />
            </div>
          );
        })}

        {/* Content Overlay Container */}
        <div className="relative z-20 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-4 pb-8 pt-12 sm:px-6 sm:pb-10 lg:px-10 lg:pb-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              {/* Unboxed Curatorial Metadata Kicker */}
              <div className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-amber-300/95">
                <span>{activePhoto.category}</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="text-slate-200">{activePhoto.date}</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="text-slate-300">{activePhoto.location}</span>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-bold leading-snug text-white text-balance">
                {activePhoto.title}
              </h1>

              <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-slate-200/90 line-clamp-2 sm:line-clamp-3">
                {activePhoto.description}
              </p>

              {/* Photographer & Album Attribution + Primary Quick View CTA */}
              <div className="mt-6 flex flex-wrap items-center gap-3 sm:gap-5">
                <button
                  type="button"
                  onClick={() => onQuickView(activePhoto)}
                  className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-lg bg-amber-400 px-5 text-sm font-bold text-slate-950 transition-colors duration-150 hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  <span>معاينة سريعة</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectAlbum(activePhoto.album)}
                  className="inline-flex h-11 items-center whitespace-nowrap rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-medium text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  ألبوم: {activePhoto.album}
                </button>

                <div className="hidden sm:flex items-center gap-3 text-xs text-slate-300">
                  <span>عدسة: {activePhoto.photographer}</span>
                  <span aria-hidden="true" className="text-slate-500">·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Eye className="h-3.5 w-3.5 text-amber-300/85" aria-hidden="true" />
                    {formatArabicNumber(activePhoto.views)}
                  </span>
                </div>
              </div>
            </div>

            {/* RTL-Aware Slider Navigation Controls */}
            {featuredPhotos.length > 1 && (
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="font-mono text-xs tracking-wider text-slate-300 tabular-nums" dir="ltr">
                  {String(safeIndex + 1).padStart(2, '0')} / {String(featuredPhotos.length).padStart(2, '0')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="الشريحة السابقة"
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/20 bg-slate-950/60 text-white backdrop-blur-sm transition-colors hover:border-amber-400/60 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="الشريحة التالية"
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/20 bg-slate-950/60 text-white backdrop-blur-sm transition-colors hover:border-amber-400/60 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Horizontal Index Rail for Quick Switching Between Featured Works */}
      {featuredPhotos.length > 1 && (
        <div className="border-t border-white/10 bg-[#0E151D]">
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-x-reverse divide-white/10 sm:grid-cols-4 px-2 sm:px-6 lg:px-10">
            {featuredPhotos.slice(0, 4).map((photo, idx) => {
              const isCurrent = idx === safeIndex;
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`group relative flex flex-col items-start px-3 py-3 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-400 sm:px-4 sm:py-3.5 ${
                    isCurrent
                      ? 'bg-white/[0.06] text-white'
                      : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-0.5 transition-colors ${
                      isCurrent ? 'bg-amber-400' : 'bg-transparent group-hover:bg-white/20'
                    }`}
                  />
                  <span className="text-[11px] font-medium text-amber-300/85">
                    {photo.category}
                  </span>
                  <span className="mt-0.5 w-full truncate text-xs sm:text-sm font-semibold">
                    {photo.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
