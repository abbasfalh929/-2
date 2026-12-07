import type { PhotoCategory } from '../types/gallery';
import { PHOTO_CATEGORIES, formatArabicNumber } from '../data/samplePhotos';

interface FooterProps {
  totalPhotos: number;
  totalAlbums: number;
  totalViews: number;
  totalDownloads: number;
  onSelectCategory: (cat: PhotoCategory) => void;
}

export function Footer({
  totalPhotos,
  totalAlbums,
  totalViews,
  totalDownloads,
  onSelectCategory,
}: FooterProps) {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white/70 dark:border-slate-800/80 dark:bg-[#0D141C]">
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:items-start">
          {/* Institutional Identity */}
          <div>
            <p className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
              أرشيف صور عباس العامري
            </p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              أرشيف تصوير رقمي مؤسسي يُعنى بحفظ وتوثيق المعالم المعمارية والفعاليات الثقافية والمشاهد التراثية بدقة عالية وبيانات تقنية موثّقة.
            </p>
          </div>

          {/* Quick Categories */}
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              أقسام الأرشيف
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
              {PHOTO_CATEGORIES.map((category) => (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category)}
                    className="transition-colors hover:text-emerald-800 dark:hover:text-amber-300"
                  >
                    {category}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Tabular Archive Summary */}
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              إحصاءات المكتبة
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">إجمالي الصور</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatArabicNumber(totalPhotos)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">الألبومات الموثّقة</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatArabicNumber(totalAlbums)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">المشاهدات</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatArabicNumber(totalViews)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">التحميلات</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatArabicNumber(totalDownloads)}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-200/80 pt-6 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-500 sm:flex-row sm:items-center">
          <p>© ٢٠٢٦ أرشيف صور عباس العامري — جميع الحقوق محفوظة لأغراض التوثيق والأرشفة الرقمية.</p>
          <p>التصوير الفوتوغرافي المؤسسي والأرشفة البصرية</p>
        </div>
      </div>
    </footer>
  );
}
