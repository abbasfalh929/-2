import { FolderKanban, LayoutGrid, Search, X } from 'lucide-react';
import type { PhotoCategory, ViewMode } from '../types/gallery';
import { PHOTO_CATEGORIES, formatArabicNumber } from '../data/samplePhotos';

interface ArchiveToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: PhotoCategory;
  onSelectCategory: (category: PhotoCategory) => void;
  categoryCounts: Record<PhotoCategory, number>;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  selectedAlbum: string | null;
  onClearAlbum: () => void;
  selectedTag: string | null;
  onClearTag: () => void;
  totalFilteredCount: number;
}

export function ArchiveToolbar({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  viewMode,
  onChangeViewMode,
  selectedAlbum,
  onClearAlbum,
  selectedTag,
  onClearTag,
  totalFilteredCount,
}: ArchiveToolbarProps) {
  return (
    <section
      id="archive-workspace"
      aria-label="أدوات البحث والتصفية"
      className="border-b border-slate-200 bg-white/85 dark:border-slate-800/80 dark:bg-[#0F1720]/90"
    >
      <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-10">
        {/* Top Row: Search Input + View Mode Toggle */}
        <div className="flex flex-col gap-3.5 md:flex-row md:items-center md:justify-between">
          {/* Live Search Bar */}
          <div className="relative flex-1 md:max-w-xl">
            <Search
              className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ابحث بالعنوان، اسم المصور، الموقع، أو الوسوم..."
              aria-label="البحث في الأرشيف الصوري"
              className="h-11 w-full rounded-lg border border-slate-300 bg-[#FBFBF9] pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-500 transition-colors focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-slate-700/90 dark:bg-[#0B1117] dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-amber-400/70 dark:focus:ring-amber-400/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="مسح نص البحث"
                className="absolute left-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Segmented View Toggle + Live Count */}
          <div className="flex items-center justify-between gap-4 md:justify-end">
            <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
              {formatArabicNumber(totalFilteredCount)}{' '}
              {totalFilteredCount === 1 ? 'صورة' : 'صورة في النتائج'}
            </span>

            <div
              role="group"
              aria-label="طريقة العرض"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/90 p-1 dark:border-slate-800 dark:bg-[#0B1117]"
            >
              <button
                type="button"
                onClick={() => onChangeViewMode('photos')}
                aria-pressed={viewMode === 'photos'}
                className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 text-xs sm:text-sm font-semibold transition-colors ${
                  viewMode === 'photos'
                    ? 'bg-white text-emerald-900 shadow-xs dark:bg-slate-800 dark:text-amber-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                <span>عرض الصور</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('albums')}
                aria-pressed={viewMode === 'albums'}
                className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 text-xs sm:text-sm font-semibold transition-colors ${
                  viewMode === 'albums'
                    ? 'bg-white text-emerald-900 shadow-xs dark:bg-slate-800 dark:text-amber-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <FolderKanban className="h-4 w-4" aria-hidden="true" />
                <span>عرض الألبومات</span>
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="التصنيفات الفوتوغرافية"
          className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {PHOTO_CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            const count = categoryCounts[category] ?? 0;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onSelectCategory(category)}
                className={`inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:focus-visible:ring-amber-400 ${
                  isActive
                    ? 'bg-emerald-800 text-white dark:bg-emerald-900/85 dark:text-amber-200 dark:ring-1 dark:ring-amber-400/35'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive
                      ? 'text-emerald-100 dark:text-amber-300/90'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {formatArabicNumber(count)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Contextual Active Album / Tag Strip */}
        {(selectedAlbum || selectedTag) && (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-200/80 pt-3.5 text-sm dark:border-slate-800">
            {selectedAlbum && (
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <span className="text-slate-500 dark:text-slate-400">الألبوم المحدد:</span>
                <span className="font-semibold text-emerald-800 dark:text-amber-300">
                  {selectedAlbum}
                </span>
                <button
                  type="button"
                  onClick={onClearAlbum}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>عرض الكل</span>
                </button>
              </div>
            )}

            {selectedTag && (
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <span className="text-slate-500 dark:text-slate-400">الوسم المحدد:</span>
                <span className="font-semibold text-emerald-800 dark:text-amber-300">
                  #{selectedTag}
                </span>
                <button
                  type="button"
                  onClick={onClearTag}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>إزالة</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
