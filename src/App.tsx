/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Megaphone } from 'lucide-react';
import type {
  AppSection,
  AssignableCategory,
  ExifMetadata,
  PhotoCategory,
  PhotoItem,
  SiteNotification,
  SiteSettings,
  ViewMode,
} from './types/gallery';
import {
  ASSIGNABLE_CATEGORIES,
  INITIAL_PHOTOS,
  PHOTO_CATEGORIES,
  buildAlbums,
  formatArabicDateFromIso,
} from './data/samplePhotos';
import { Header } from './components/Header';
import { HeroShowcase } from './components/HeroShowcase';
import { ArchiveToolbar } from './components/ArchiveToolbar';
import { PhotoGrid } from './components/PhotoGrid';
import { AlbumsView } from './components/AlbumsView';
import { LightboxModal } from './components/LightboxModal';
import { UploadDrawer } from './components/UploadDrawer';
import { Footer } from './components/Footer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AuthModal } from './components/AuthModal';
import { DirectMessageDrawer, type ChatTarget } from './components/DirectMessageDrawer';
import { AdminPanel } from './components/AdminPanel';
import { copyTextToClipboard, downloadPhotoAsset } from './utils/imageExport';
import { useAuth } from './hooks/useAuth';
import { isSupabaseConfigured, supabase } from './lib/supabaseClient';

const STORAGE_THEME_KEY = 'arabic_photo_archive_theme_v1';

interface SupabasePhotoRow {
  id: string;
  user_id?: string | null;
  title: string;
  description?: string | null;
  image_url: string;
  storage_path?: string | null;
  category?: string | null;
  album?: string | null;
  location?: string | null;
  photographer?: string | null;
  tags?: string[] | null;
  exif?: Partial<ExifMetadata> | null;
  status?: 'pending' | 'approved' | 'rejected';
  is_featured?: boolean | null;
  views?: number | null;
  downloads?: number | null;
  created_at?: string;
}

function mapSupabasePhoto(row: SupabasePhotoRow): PhotoItem {
  const validCategory = ASSIGNABLE_CATEGORIES.includes(row.category as AssignableCategory)
    ? (row.category as AssignableCategory)
    : 'معالم وعمارة';
  const isoDate = (row.created_at ?? new Date().toISOString()).slice(0, 10);
  const shortId = row.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();

  return {
    id: row.id,
    accessionCode: `ARC-${isoDate.slice(0, 4)}-${shortId || 'LIVE'}`,
    title: row.title,
    description: row.description || 'صورة موثقة في أرشيف صور عباس العامري.',
    imageUrl: row.image_url,
    storagePath: row.storage_path ?? null,
    category: validCategory,
    album: row.album || 'مختارات الأرشيف',
    date: formatArabicDateFromIso(isoDate),
    isoDate,
    location: row.location || 'العراق',
    photographer: row.photographer || 'مصور الأرشيف',
    photographerId: row.user_id ?? null,
    status: row.status ?? 'approved',
    tags: Array.isArray(row.tags) ? row.tags : [],
    views: row.views ?? 0,
    downloads: row.downloads ?? 0,
    featured: Boolean(row.is_featured),
    isFromSupabase: true,
    aspectClass: 'aspect-[4/3]',
    exif: {
      camera: row.exif?.camera || 'غير محدد',
      lens: row.exif?.lens || 'غير محدد',
      aperture: row.exif?.aperture || '—',
      shutterSpeed: row.exif?.shutterSpeed || '—',
      iso: row.exif?.iso || '—',
      dimensions: row.exif?.dimensions || '—',
    },
  };
}

export default function App() {
  const { user, isAdmin, isBanned, bannedNotice, clearBannedNotice } = useAuth();

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // Fallback to dark institutional default
    }
    return true;
  });

  const [appSection, setAppSection] = useState<AppSection>(() =>
    window.location.pathname === '/admin' ? 'admin' : 'gallery'
  );
  const [supabasePhotos, setSupabasePhotos] = useState<PhotoItem[]>([]);
  const [samplePhotos, setSamplePhotos] = useState<PhotoItem[]>(INITIAL_PHOTOS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PhotoCategory>('الكل');
  const [viewMode, setViewMode] = useState<ViewMode>('photos');
  const [selectedAlbum, setSelectedAlbum] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Social & Backend state
  const [likesCountMap, setLikesCountMap] = useState<Record<string, number>>({});
  const [likedPhotoIds, setLikedPhotoIds] = useState<Set<string>>(new Set());
  const [notifications, setNotifications] = useState<SiteNotification[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({
    announcement_banner: '',
    allow_registrations: true,
  });
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

  // Modals & Drawers
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);
  const [isDmOpen, setIsDmOpen] = useState(false);
  const [dmTarget, setDmTarget] = useState<ChatTarget | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const photos = useMemo(
    () => [...supabasePhotos, ...samplePhotos],
    [supabasePhotos, samplePhotos]
  );

  // Sync `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage restrictions
    }
  }, [isDark]);

  // Sync browser back/forward for `/admin` route
  useEffect(() => {
    const handlePopState = () => {
      setAppSection(window.location.pathname === '/admin' ? 'admin' : 'gallery');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateSection = useCallback((next: AppSection) => {
    setAppSection(next);
    const targetPath = next === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  // Show banned notice immediately if a banned session was detected
  useEffect(() => {
    if (bannedNotice) {
      showToast(bannedNotice);
    }
  }, [bannedNotice, showToast]);

  // Load approved photos, notifications, site_settings, and likes from Supabase
  const loadSupabaseData = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) return;

    const [photosRes, notifRes, settingsRes, likesRes] = await Promise.all([
      supabase
        .from('photos')
        .select(
          'id, user_id, title, description, image_url, storage_path, category, album, location, photographer, tags, exif, status, is_featured, views, downloads, created_at'
        )
        .eq('status', 'approved')
        .order('created_at', { ascending: false }),
      supabase
        .from('notifications')
        .select('id, title, message, created_at, created_by')
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('site_settings')
        .select('id, announcement_banner, allow_registrations, updated_at')
        .limit(1)
        .maybeSingle(),
      supabase.from('likes').select('photo_id, user_id'),
    ]);

    if (!photosRes.error && photosRes.data) {
      setSupabasePhotos((photosRes.data as SupabasePhotoRow[]).map(mapSupabasePhoto));
    }

    if (!notifRes.error && notifRes.data) {
      setNotifications(notifRes.data as SiteNotification[]);
    }

    if (!settingsRes.error && settingsRes.data) {
      const row = settingsRes.data as SiteSettings;
      setSiteSettings({
        id: row.id,
        announcement_banner: row.announcement_banner ?? '',
        allow_registrations: row.allow_registrations ?? true,
        updated_at: row.updated_at,
      });
    }

    if (!likesRes.error && likesRes.data) {
      const counts: Record<string, number> = {};
      const mine = new Set<string>();
      for (const row of likesRes.data as { photo_id: string; user_id: string }[]) {
        counts[row.photo_id] = (counts[row.photo_id] ?? 0) + 1;
        if (user && row.user_id === user.id) {
          mine.add(row.photo_id);
        }
      }
      setLikesCountMap(counts);
      setLikedPhotoIds(mine);
    }
  }, [user]);

  useEffect(() => {
    void loadSupabaseData();
  }, [loadSupabaseData]);

  // Real-time subscriptions for likes, notifications, and site_settings
  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) return;

    const channel = supabase
      .channel('public-archive-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'likes' },
        () => {
          void supabase
            ?.from('likes')
            .select('photo_id, user_id')
            .then(({ data }) => {
              if (!data) return;
              const counts: Record<string, number> = {};
              const mine = new Set<string>();
              for (const row of data as { photo_id: string; user_id: string }[]) {
                counts[row.photo_id] = (counts[row.photo_id] ?? 0) + 1;
                if (user && row.user_id === user.id) {
                  mine.add(row.photo_id);
                }
              }
              setLikesCountMap(counts);
              setLikedPhotoIds(mine);
            });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => {
          void supabase
            ?.from('notifications')
            .select('id, title, message, created_at, created_by')
            .order('created_at', { ascending: false })
            .limit(20)
            .then(({ data }) => {
              if (data) setNotifications(data as SiteNotification[]);
            });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        () => {
          void supabase
            ?.from('site_settings')
            .select('id, announcement_banner, allow_registrations, updated_at')
            .limit(1)
            .maybeSingle()
            .then(({ data }) => {
              if (data) {
                const row = data as SiteSettings;
                setSiteSettings({
                  id: row.id,
                  announcement_banner: row.announcement_banner ?? '',
                  allow_registrations: row.allow_registrations ?? true,
                });
              }
            });
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [user]);

  // Open shared deep-link `?photo=<id>` on initial mount if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('photo');
    if (sharedId && photos.some((p) => p.id === sharedId)) {
      setActivePhotoId(sharedId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter logic for Search, Category, Album, and Tag
  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter((photo) => {
      if (selectedCategory !== 'الكل' && photo.category !== selectedCategory) {
        return false;
      }
      if (selectedAlbum && photo.album !== selectedAlbum) {
        return false;
      }
      if (selectedTag && !photo.tags.includes(selectedTag)) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        photo.title,
        photo.description,
        photo.photographer,
        photo.location,
        photo.album,
        photo.category,
        photo.accessionCode,
        ...photo.tags,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [photos, searchQuery, selectedCategory, selectedAlbum, selectedTag]);

  const categoryCounts = useMemo(() => {
    const counts = {} as Record<PhotoCategory, number>;
    for (const cat of PHOTO_CATEGORIES) {
      counts[cat] = 0;
    }
    const q = searchQuery.trim().toLowerCase();
    for (const photo of photos) {
      if (selectedAlbum && photo.album !== selectedAlbum) continue;
      if (selectedTag && !photo.tags.includes(selectedTag)) continue;
      if (q) {
        const haystack = [
          photo.title,
          photo.description,
          photo.photographer,
          photo.location,
          photo.album,
          photo.category,
          ...photo.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) continue;
      }
      counts['الكل'] += 1;
      counts[photo.category] = (counts[photo.category] ?? 0) + 1;
    }
    return counts;
  }, [photos, searchQuery, selectedAlbum, selectedTag]);

  const featuredPhotos = useMemo(() => {
    const marked = photos.filter((p) => p.featured);
    return marked.length > 0 ? marked : photos.slice(0, 4);
  }, [photos]);

  const allAlbums = useMemo(() => buildAlbums(photos), [photos]);
  const filteredAlbums = useMemo(() => buildAlbums(filteredPhotos), [filteredPhotos]);
  const existingAlbumNames = useMemo(() => allAlbums.map((a) => a.name), [allAlbums]);

  const lightboxList = useMemo(() => {
    if (!activePhotoId) return filteredPhotos;
    if (filteredPhotos.some((p) => p.id === activePhotoId)) {
      return filteredPhotos;
    }
    return photos;
  }, [activePhotoId, filteredPhotos, photos]);

  const activePhotoIndex = useMemo(
    () => lightboxList.findIndex((p) => p.id === activePhotoId),
    [lightboxList, activePhotoId]
  );

  const activePhoto = activePhotoIndex >= 0 ? lightboxList[activePhotoIndex] : null;

  // Strictly gated upload trigger
  const handleRequestUpload = () => {
    if (!isSupabaseConfigured) {
      showToast('يرجى إعداد متغيرات Supabase البيئية أولاً لتفعيل رفع الصور.');
      return;
    }
    if (!user) {
      setAuthPromptReason('يجب تسجيل الدخول أو إنشاء حساب لإضافة صور إلى الأرشيف.');
      setIsAuthOpen(true);
      return;
    }
    if (isBanned) {
      showToast('حسابك محظور ولا يمكنك رفع الصور.');
      return;
    }
    setIsUploadOpen(true);
  };

  // Like button handler connected to Supabase `likes` table
  const handleToggleLike = async (photo: PhotoItem) => {
    if (!isSupabaseConfigured || !supabase) {
      showToast('يتطلب التفاعل بالإعجاب تفعيل اتصال Supabase.');
      return;
    }
    if (!user) {
      setAuthPromptReason('سجّل الدخول أو أنشئ حساباً للإعجاب بالصور وحفظ تفاعلك.');
      setIsAuthOpen(true);
      return;
    }
    if (isBanned) {
      showToast('حسابك محظور ولا يمكنك التفاعل مع الصور.');
      return;
    }

    const alreadyLiked = likedPhotoIds.has(photo.id);
    const prevCount = likesCountMap[photo.id] ?? 0;

    // Optimistic update
    setLikedPhotoIds((prev) => {
      const next = new Set(prev);
      if (alreadyLiked) next.delete(photo.id);
      else next.add(photo.id);
      return next;
    });
    setLikesCountMap((prev) => ({
      ...prev,
      [photo.id]: Math.max(0, prevCount + (alreadyLiked ? -1 : 1)),
    }));

    if (alreadyLiked) {
      const { error } = await supabase
        .from('likes')
        .delete()
        .eq('photo_id', photo.id)
        .eq('user_id', user.id);

      if (error) {
        // Rollback on failure
        setLikedPhotoIds((prev) => new Set(prev).add(photo.id));
        setLikesCountMap((prev) => ({ ...prev, [photo.id]: prevCount }));
        showToast('تعذّر تحديث الإعجاب حالياً.');
      }
    } else {
      const { error } = await supabase.from('likes').insert({
        photo_id: photo.id,
        user_id: user.id,
      });

      if (error) {
        setLikedPhotoIds((prev) => {
          const next = new Set(prev);
          next.delete(photo.id);
          return next;
        });
        setLikesCountMap((prev) => ({ ...prev, [photo.id]: prevCount }));
        showToast('تعذّر تسجيل الإعجاب حالياً.');
      }
    }
  };

  // Direct Messaging trigger next to photographer's name
  const handleMessagePhotographer = (photo: PhotoItem) => {
    if (!isSupabaseConfigured) {
      showToast('يتطلب نظام المراسلة المباشرة تفعيل اتصال Supabase.');
      return;
    }
    if (!user) {
      setAuthPromptReason(`سجّل الدخول لبدء مراسلة مباشرة مع ${photo.photographer}.`);
      setIsAuthOpen(true);
      return;
    }
    if (isBanned) {
      showToast('حسابك محظور ولا يمكنك إرسال رسائل مباشرة.');
      return;
    }

    if (photo.photographerId && photo.photographerId === user.id) {
      showToast('هذه الصورة منشورة بحسابك الشخصي.');
      return;
    }

    setActivePhotoId(null);
    if (photo.photographerId) {
      setDmTarget({ id: photo.photographerId, name: photo.photographer });
    } else {
      setDmTarget(null);
      showToast('يمكنك اختيار المصوّر من قائمة الأعضاء المسجلين في صندوق الرسائل.');
    }
    setIsDmOpen(true);
  };

  const handleOpenPhoto = (photo: PhotoItem) => {
    setActivePhotoId(photo.id);
    if (photo.isFromSupabase && supabase) {
      const nextViews = photo.views + 1;
      setSupabasePhotos((prev) =>
        prev.map((item) => (item.id === photo.id ? { ...item, views: nextViews } : item))
      );
      void supabase.from('photos').update({ views: nextViews }).eq('id', photo.id);
    } else {
      setSamplePhotos((prev) =>
        prev.map((item) =>
          item.id === photo.id ? { ...item, views: item.views + 1 } : item
        )
      );
    }
  };

  const handleLightboxPrev = () => {
    if (lightboxList.length <= 1 || activePhotoIndex < 0) return;
    const nextIdx = (activePhotoIndex - 1 + lightboxList.length) % lightboxList.length;
    handleOpenPhoto(lightboxList[nextIdx]);
  };

  const handleLightboxNext = () => {
    if (lightboxList.length <= 1 || activePhotoIndex < 0) return;
    const nextIdx = (activePhotoIndex + 1) % lightboxList.length;
    handleOpenPhoto(lightboxList[nextIdx]);
  };

  const handleDownload = async (photo: PhotoItem) => {
    await downloadPhotoAsset(photo);
    if (photo.isFromSupabase && supabase) {
      const nextDownloads = photo.downloads + 1;
      setSupabasePhotos((prev) =>
        prev.map((item) =>
          item.id === photo.id ? { ...item, downloads: nextDownloads } : item
        )
      );
      void supabase.from('photos').update({ downloads: nextDownloads }).eq('id', photo.id);
    } else {
      setSamplePhotos((prev) =>
        prev.map((item) =>
          item.id === photo.id ? { ...item, downloads: item.downloads + 1 } : item
        )
      );
    }
    showToast(`بدأ تحميل الصورة (${photo.accessionCode})`);
  };

  const handleShare = async (photo: PhotoItem) => {
    const url = new URL(window.location.href);
    url.searchParams.set('photo', photo.id);
    const copied = await copyTextToClipboard(url.toString());
    showToast(
      copied
        ? 'تم نسخ رابط الصورة إلى الحافظة بنجاح'
        : 'تعذر النسخ التلقائي — يمكنك نسخ الرابط من شريط العنوان'
    );
  };

  const scrollToWorkspace = () => {
    if (appSection !== 'gallery') {
      navigateSection('gallery');
      window.setTimeout(() => {
        document
          .getElementById('archive-workspace')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return;
    }
    document
      .getElementById('archive-workspace')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToHero = () => {
    if (appSection !== 'gallery') {
      navigateSection('gallery');
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAlbum = (albumName: string) => {
    setSelectedAlbum(albumName);
    setViewMode('photos');
    scrollToWorkspace();
  };

  const handleSelectTag = (tag: string) => {
    setSelectedTag(tag);
    setViewMode('photos');
    scrollToWorkspace();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('الكل');
    setSelectedAlbum(null);
    setSelectedTag(null);
  };

  const totalViews = useMemo(
    () => photos.reduce((sum, p) => sum + p.views, 0),
    [photos]
  );
  const totalDownloads = useMemo(
    () => photos.reduce((sum, p) => sum + p.downloads, 0),
    [photos]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-slate-900 transition-colors duration-200 dark:bg-[#0B1117] dark:text-slate-100">
      <Header
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        appSection={appSection}
        viewMode={viewMode}
        onNavigateView={(mode) => {
          setViewMode(mode);
          if (mode === 'albums') {
            setSelectedAlbum(null);
          }
          scrollToWorkspace();
        }}
        onScrollToHero={scrollToHero}
        onOpenUpload={handleRequestUpload}
        onOpenAuth={() => {
          setAuthPromptReason(null);
          setIsAuthOpen(true);
        }}
        onOpenInbox={() => {
          setDmTarget(null);
          setIsDmOpen(true);
        }}
        onOpenAdmin={() => {
          if (isAdmin) {
            navigateSection(appSection === 'admin' ? 'gallery' : 'admin');
          }
        }}
        unreadMessagesCount={unreadMessagesCount}
        notifications={notifications}
      />

      {/* Graceful Arabic Configuration Alert when Supabase Env Vars Are Missing */}
      {!isSupabaseConfigured && (
        <div
          role="alert"
          className="border-b border-amber-500/35 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 dark:border-amber-400/25 dark:bg-amber-950/35 dark:text-amber-200"
        >
          <div className="mx-auto flex max-w-[1440px] items-start sm:items-center gap-2.5 sm:px-2 lg:px-6">
            <AlertTriangle className="mt-0.5 sm:mt-0 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
            <p>
              <strong>تنبيه إعداد الخادم (Supabase):</strong> لم يتم ضبط متغيرات البيئة{' '}
              <code className="font-mono text-xs" dir="ltr">VITE_SUPABASE_URL</code> و{' '}
              <code className="font-mono text-xs" dir="ltr">VITE_SUPABASE_ANON_KEY</code> بعد.
              يعمل الأرشيف حالياً بوضع التصفح، وستتفعّل الحسابات ورفع الصور والتعليقات والمراسلة ولوحة الأدمن تلقائياً فور إضافتها.
            </p>
          </div>
        </div>
      )}

      {/* Site-Wide Announcement Banner from `site_settings` */}
      {siteSettings.announcement_banner && (
        <div
          role="region"
          aria-label="إعلان الموقع"
          className="border-b border-emerald-800/25 bg-emerald-900 px-4 py-2.5 text-xs sm:text-sm font-medium text-amber-100 dark:border-amber-400/20 dark:bg-emerald-950/90"
        >
          <div className="mx-auto flex max-w-[1440px] items-center justify-center gap-2 text-center">
            <Megaphone className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span>{siteSettings.announcement_banner}</span>
          </div>
        </div>
      )}

      {/* Main Content Area: Admin Dashboard or Public Gallery */}
      <main className="flex-1">
        {appSection === 'admin' ? (
          <AdminPanel
            onBackToGallery={() => navigateSection('gallery')}
            onDataChanged={() => void loadSupabaseData()}
            onToast={showToast}
          />
        ) : (
          <>
            <HeroShowcase
              featuredPhotos={featuredPhotos}
              onQuickView={handleOpenPhoto}
              onSelectAlbum={handleOpenAlbum}
            />

            <ArchiveToolbar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              categoryCounts={categoryCounts}
              viewMode={viewMode}
              onChangeViewMode={(mode) => {
                setViewMode(mode);
                if (mode === 'albums') {
                  setSelectedAlbum(null);
                }
              }}
              selectedAlbum={selectedAlbum}
              onClearAlbum={() => setSelectedAlbum(null)}
              selectedTag={selectedTag}
              onClearTag={() => setSelectedTag(null)}
              totalFilteredCount={filteredPhotos.length}
            />

            <section
              aria-label={viewMode === 'photos' ? 'معرض الصور الفوتوغرافية' : 'ألبومات الأرشيف'}
              className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-10"
            >
              {viewMode === 'photos' ? (
                <PhotoGrid
                  photos={filteredPhotos}
                  likesCountMap={likesCountMap}
                  likedPhotoIds={likedPhotoIds}
                  onToggleLike={(photo) => void handleToggleLike(photo)}
                  onMessagePhotographer={handleMessagePhotographer}
                  onOpenPhoto={handleOpenPhoto}
                  onQuickDownload={handleDownload}
                  onResetFilters={handleResetFilters}
                />
              ) : (
                <AlbumsView albums={filteredAlbums} onOpenAlbum={handleOpenAlbum} />
              )}
            </section>
          </>
        )}
      </main>

      <Footer
        totalPhotos={photos.length}
        totalAlbums={allAlbums.length}
        totalViews={totalViews}
        totalDownloads={totalDownloads}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          setSelectedAlbum(null);
          setViewMode('photos');
          scrollToWorkspace();
        }}
      />

      {/* Full-Screen Lightbox Viewer with Likes, Direct Messaging & Comments */}
      <LightboxModal
        photo={activePhoto}
        currentIndex={activePhotoIndex}
        totalCount={lightboxList.length}
        likesCount={activePhoto ? (likesCountMap[activePhoto.id] ?? activePhoto.likesCount ?? 0) : 0}
        isLiked={activePhoto ? likedPhotoIds.has(activePhoto.id) : false}
        onToggleLike={(photo) => void handleToggleLike(photo)}
        onMessagePhotographer={handleMessagePhotographer}
        onPromptSignIn={(reason) => {
          setAuthPromptReason(reason);
          setIsAuthOpen(true);
        }}
        onClose={() => setActivePhotoId(null)}
        onPrev={handleLightboxPrev}
        onNext={handleLightboxNext}
        onDownload={handleDownload}
        onShare={handleShare}
        onSelectAlbum={handleOpenAlbum}
        onSelectTag={handleSelectTag}
      />

      {/* Authenticated Upload Drawer (uploads to Supabase `gallery-images` with status = pending) */}
      <UploadDrawer
        isOpen={isUploadOpen}
        existingAlbums={existingAlbumNames}
        onClose={() => setIsUploadOpen(false)}
        onSubmittedPending={(msg) => showToast(msg)}
        onAddPhotoFallback={(item) => {
          setSamplePhotos((prev) => [item, ...prev]);
          showToast(`تمت إضافة "${item.title}"`);
        }}
      />

      {/* Sign In / Sign Up Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        promptReason={authPromptReason}
        allowRegistrations={siteSettings.allow_registrations}
        onClose={() => {
          setIsAuthOpen(false);
          setAuthPromptReason(null);
          clearBannedNotice();
        }}
        onSuccess={(msg) => showToast(msg)}
      />

      {/* Direct Messages & Inbox Drawer */}
      <DirectMessageDrawer
        isOpen={isDmOpen}
        initialTarget={dmTarget}
        onClose={() => setIsDmOpen(false)}
        onUnreadCountChange={setUnreadMessagesCount}
      />

      {/* Accessible Notification Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-lg border border-emerald-700/30 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl dark:border-amber-400/35 dark:bg-[#131E2A]"
        >
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-400 dark:text-amber-400" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
