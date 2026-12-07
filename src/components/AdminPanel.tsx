import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Ban,
  Check,
  CheckCircle2,
  Image as ImageIcon,
  Megaphone,
  RefreshCw,
  Settings,
  Shield,
  ShieldOff,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  GALLERY_BUCKET,
  extractGalleryStoragePath,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabaseClient';
import type {
  PhotoModerationStatus,
  SiteNotification,
  SiteSettings,
  UserProfile,
} from '../types/gallery';
import { ResilientImage } from './ResilientImage';
import { formatArabicNumber } from '../data/samplePhotos';

type AdminTab = 'photos' | 'members' | 'notifications' | 'settings';
type PhotoFilter = 'pending' | 'approved' | 'all';

interface AdminPhotoRow {
  id: string;
  user_id?: string | null;
  title: string;
  description?: string | null;
  image_url: string;
  storage_path?: string | null;
  category?: string | null;
  album?: string | null;
  photographer?: string | null;
  status: PhotoModerationStatus;
  is_featured: boolean;
  views?: number;
  downloads?: number;
  created_at: string;
}

interface AdminPanelProps {
  onBackToGallery: () => void;
  onDataChanged: () => void;
  onToast: (msg: string) => void;
}

export function AdminPanel({
  onBackToGallery,
  onDataChanged,
  onToast,
}: AdminPanelProps) {
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('photos');

  // Photos tab state
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>('pending');
  const [adminPhotos, setAdminPhotos] = useState<AdminPhotoRow[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);

  // Members tab state
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Notifications tab state
  const [notifications, setNotifications] = useState<SiteNotification[]>([]);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [savingNotif, setSavingNotif] = useState(false);

  // Settings tab state
  const [settingsRowId, setSettingsRowId] = useState<string | number | undefined>(undefined);
  const [bannerText, setBannerText] = useState('');
  const [allowRegistrations, setAllowRegistrations] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchPhotos = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    setLoadingPhotos(true);
    setErrorMsg(null);
    let query = supabase
      .from('photos')
      .select(
        'id, user_id, title, description, image_url, storage_path, category, album, photographer, status, is_featured, views, downloads, created_at'
      )
      .order('created_at', { ascending: false });

    if (photoFilter !== 'all') {
      query = query.eq('status', photoFilter);
    }

    const { data, error } = await query;
    if (error) {
      setErrorMsg(`تعذّر تحميل الصور: ${error.message}`);
    } else {
      setAdminPhotos((data as AdminPhotoRow[]) ?? []);
    }
    setLoadingPhotos(false);
  }, [isAdmin, photoFilter]);

  const fetchMembers = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    setLoadingMembers(true);
    setErrorMsg(null);
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, status, avatar_url, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMsg(`تعذّر تحميل الأعضاء: ${error.message}`);
    } else {
      setMembers((data as UserProfile[]) ?? []);
    }
    setLoadingMembers(false);
  }, [isAdmin]);

  const fetchNotifications = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    const { data } = await supabase
      .from('notifications')
      .select('id, title, message, created_at, created_by')
      .order('created_at', { ascending: false });
    if (data) {
      setNotifications(data as SiteNotification[]);
    }
  }, [isAdmin]);

  const fetchSettings = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    const { data } = await supabase
      .from('site_settings')
      .select('id, announcement_banner, allow_registrations, updated_at')
      .limit(1)
      .maybeSingle();

    if (data) {
      const row = data as SiteSettings;
      setSettingsRowId(row.id);
      setBannerText(row.announcement_banner ?? '');
      setAllowRegistrations(row.allow_registrations ?? true);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin || !isSupabaseConfigured) return;
    if (activeTab === 'photos') void fetchPhotos();
    if (activeTab === 'members') void fetchMembers();
    if (activeTab === 'notifications') void fetchNotifications();
    if (activeTab === 'settings') void fetchSettings();
  }, [activeTab, isAdmin, fetchPhotos, fetchMembers, fetchNotifications, fetchSettings]);

  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          صلاحية الوصول محصورة بالإدارة
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          يجب تسجيل الدخول بحساب يملك صلاحية الأدمن لعرض لوحة التحكم.
        </p>
        <button
          type="button"
          onClick={onBackToGallery}
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-800 px-5 text-sm font-semibold text-white hover:bg-emerald-900 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span>العودة إلى المعرض</span>
        </button>
      </section>
    );
  }

  // --- Photo Moderation Handlers ---
  const handleApprovePhoto = async (photo: AdminPhotoRow) => {
    if (!supabase) return;
    setBusyId(photo.id);
    const { error } = await supabase
      .from('photos')
      .update({ status: 'approved' })
      .eq('id', photo.id);

    if (error) {
      setErrorMsg(`فشل اعتماد الصورة: ${error.message}`);
    } else {
      onToast(`تم اعتماد ونشر "${photo.title}"`);
      await fetchPhotos();
      onDataChanged();
    }
    setBusyId(null);
  };

  const handleToggleFeatured = async (photo: AdminPhotoRow) => {
    if (!supabase) return;
    setBusyId(photo.id);
    const nextVal = !photo.is_featured;
    const { error } = await supabase
      .from('photos')
      .update({ is_featured: nextVal })
      .eq('id', photo.id);

    if (error) {
      setErrorMsg(`فشل تحديث التمييز: ${error.message}`);
    } else {
      onToast(nextVal ? 'تمت إضافة الصورة إلى الشريط المميز' : 'تمت إزالة الصورة من الشريط المميز');
      await fetchPhotos();
      onDataChanged();
    }
    setBusyId(null);
  };

  const handleDeletePhoto = async (photo: AdminPhotoRow) => {
    if (!supabase) return;
    setBusyId(photo.id);
    setErrorMsg(null);

    const storagePath = extractGalleryStoragePath(photo.storage_path, photo.image_url);
    if (storagePath) {
      await supabase.storage.from(GALLERY_BUCKET).remove([storagePath]);
    }

    const { error } = await supabase.from('photos').delete().eq('id', photo.id);
    if (error) {
      setErrorMsg(`تعذّر حذف الصورة: ${error.message}`);
    } else {
      onToast(`تم رفض وحذف "${photo.title}" من قاعدة البيانات والتخزين`);
      setAdminPhotos((prev) => prev.filter((item) => item.id !== photo.id));
      onDataChanged();
    }
    setBusyId(null);
  };

  // --- Member Moderation Handlers ---
  const handleUpdateMemberStatus = async (
    member: UserProfile,
    nextStatus: 'approved' | 'banned'
  ) => {
    if (!supabase) return;
    if (member.id === user?.id && nextStatus === 'banned') {
      setErrorMsg('لا يمكنك حظر حسابك الشخصي من لوحة التحكم.');
      return;
    }
    setBusyId(member.id);
    const { error } = await supabase
      .from('profiles')
      .update({ status: nextStatus })
      .eq('id', member.id);

    if (error) {
      setErrorMsg(`فشل تحديث حالة العضو: ${error.message}`);
    } else {
      onToast(
        nextStatus === 'banned'
          ? `تم حظر حساب ${member.full_name || member.email}`
          : `تم اعتماد وتفعيل حساب ${member.full_name || member.email}`
      );
      await fetchMembers();
    }
    setBusyId(null);
  };

  const handleToggleMemberRole = async (member: UserProfile) => {
    if (!supabase) return;
    if (member.id === user?.id) {
      setErrorMsg('لا يمكنك تغيير صلاحية حسابك الشخصي من هنا.');
      return;
    }
    const nextRole = member.role === 'admin' ? 'user' : 'admin';
    setBusyId(member.id);
    const { error } = await supabase
      .from('profiles')
      .update({ role: nextRole })
      .eq('id', member.id);

    if (error) {
      setErrorMsg(`فشل تغيير الصلاحية: ${error.message}`);
    } else {
      onToast(
        nextRole === 'admin'
          ? `تمت ترقية ${member.full_name || member.email} إلى أدمن`
          : `تم تخفيض صلاحية ${member.full_name || member.email} إلى عضو عادي`
      );
      await fetchMembers();
    }
    setBusyId(null);
  };

  // --- Broadcast Notifications Handlers ---
  const handleCreateNotification = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !notifTitle.trim() || !notifMessage.trim()) return;
    setSavingNotif(true);
    setErrorMsg(null);

    const { error } = await supabase.from('notifications').insert({
      title: notifTitle.trim(),
      message: notifMessage.trim(),
      created_by: user?.id ?? null,
    });

    if (error) {
      setErrorMsg(`تعذّر نشر الإشعار: ${error.message}`);
    } else {
      setNotifTitle('');
      setNotifMessage('');
      onToast('تم نشر الإشعار العام بنجاح لجميع الزوار والأعضاء');
      await fetchNotifications();
      onDataChanged();
    }
    setSavingNotif(false);
  };

  const handleDeleteNotification = async (id: string) => {
    if (!supabase) return;
    setBusyId(id);
    const { error } = await supabase.from('notifications').delete().eq('id', id);
    if (error) {
      setErrorMsg(`تعذّر حذف الإشعار: ${error.message}`);
    } else {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      onToast('تم حذف الإشعار العام');
      onDataChanged();
    }
    setBusyId(null);
  };

  // --- Site Settings Handler ---
  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSavingSettings(true);
    setErrorMsg(null);

    const payload = {
      announcement_banner: bannerText.trim(),
      allow_registrations: allowRegistrations,
      updated_at: new Date().toISOString(),
    };

    const query =
      settingsRowId !== undefined
        ? supabase.from('site_settings').update(payload).eq('id', settingsRowId)
        : supabase
            .from('site_settings')
            .upsert({ id: 1, ...payload }, { onConflict: 'id' });

    const { error } = await query;
    if (error) {
      setErrorMsg(`تعذّر حفظ إعدادات الموقع: ${error.message}`);
    } else {
      onToast('تم حفظ إعدادات الموقع وتحديثها مباشرة');
      await fetchSettings();
      onDataChanged();
    }
    setSavingSettings(false);
  };

  return (
    <section
      aria-label="لوحة تحكم الأدمن"
      className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10"
    >
      {/* Top Admin Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            لوحة تحكم الأدمن
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            إدارة الصور المعلّقة والمنشورة، صلاحيات الأعضاء، الإشعارات العامة، وإعدادات المنصة.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToGallery}
          className="inline-flex h-10 items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span>العودة إلى المعرض</span>
        </button>
      </div>

      {/* 4 Admin Navigation Tabs */}
      <div
        role="tablist"
        aria-label="أقسام لوحة التحكم"
        className="no-scrollbar mt-6 flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-3 dark:border-slate-800"
      >
        {(
          [
            { id: 'photos', label: 'إدارة الصور', icon: ImageIcon },
            { id: 'members', label: 'إدارة الأعضاء', icon: Users },
            { id: 'notifications', label: 'الإشعارات والرسائل العامة', icon: Megaphone },
            { id: 'settings', label: 'إعدادات الموقع', icon: Settings },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => {
                setActiveTab(id);
                setErrorMsg(null);
              }}
              className={`inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-4 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-emerald-800 text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/80'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300"
        >
          {errorMsg}
        </div>
      )}

      {/* TAB 1: PHOTOS MODERATION */}
      {activeTab === 'photos' && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0B1117]">
              {(
                [
                  { id: 'pending', label: 'قيد المراجعة' },
                  { id: 'approved', label: 'المنشورة' },
                  { id: 'all', label: 'الكل' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPhotoFilter(item.id)}
                  className={`h-8 rounded-md px-3 text-xs sm:text-sm font-semibold transition-colors ${
                    photoFilter === item.id
                      ? 'bg-white text-emerald-900 shadow-xs dark:bg-slate-800 dark:text-amber-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void fetchPhotos()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تحديث القائمة</span>
            </button>
          </div>

          {loadingPhotos ? (
            <p className="py-12 text-center text-sm text-slate-500">جارٍ تحميل الصور...</p>
          ) : adminPhotos.length === 0 ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111923]">
              <p className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                لا توجد صور ضمن هذا التصنيف حالياً
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                ستظهر هنا الصور المرفوعة من الأعضاء فور إرسالها.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {adminPhotos.map((photo) => {
                const isBusy = busyId === photo.id;
                return (
                  <article
                    key={photo.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111923]"
                  >
                    <div className="relative aspect-[16/10] w-full bg-slate-900">
                      <ResilientImage
                        src={photo.image_url}
                        alt={photo.title}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {photo.category || 'عام'} · {photo.photographer || 'مصوّر'}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {photo.status === 'approved'
                            ? 'حالة: منشورة'
                            : photo.status === 'pending'
                              ? 'حالة: قيد المراجعة'
                              : 'حالة: مرفوضة'}
                        </span>
                      </div>

                      <h3 className="mt-1.5 font-display text-base font-bold text-slate-950 dark:text-white">
                        {photo.title}
                      </h3>

                      {photo.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                          {photo.description}
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                        {photo.status !== 'approved' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleApprovePhoto(photo)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>اعتماد ونشر</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleFeatured(photo)}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors disabled:opacity-50 ${
                            photo.is_featured
                              ? 'border-amber-500/60 bg-amber-50 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300'
                              : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${photo.is_featured ? 'fill-current' : ''}`}
                            aria-hidden="true"
                          />
                          <span>{photo.is_featured ? 'مميزة' : 'تمييز'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeletePhoto(photo)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-300 px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/70 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>رفض وحذف</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MEMBERS MANAGEMENT */}
      {activeTab === 'members' && (
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              إجمالي الحسابات المسجلة: {formatArabicNumber(members.length)}
            </p>
            <button
              type="button"
              onClick={() => void fetchMembers()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تحديث</span>
            </button>
          </div>

          {loadingMembers ? (
            <p className="py-12 text-center text-sm text-slate-500">جارٍ تحميل قائمة الأعضاء...</p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111923]">
              <table className="w-full min-w-[680px] text-right text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-[#0B1117] dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">العضو</th>
                    <th className="px-4 py-3">البريد الإلكتروني</th>
                    <th className="px-4 py-3">الصلاحية</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-4 py-3">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                  {members.map((member) => {
                    const isSelf = member.id === user?.id;
                    const isBusy = busyId === member.id;
                    return (
                      <tr key={member.id}>
                        <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-slate-100">
                          {member.full_name || 'بدون اسم'}
                          {isSelf && (
                            <span className="mr-2 text-xs font-normal text-emerald-700 dark:text-amber-300">
                              (أنت)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300" dir="ltr">
                          {member.email}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {member.role === 'admin' ? 'أدمن' : 'عضو'}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold">
                          {member.status === 'banned' ? (
                            <span className="text-red-700 dark:text-red-400">محظور</span>
                          ) : member.status === 'pending' ? (
                            <span className="text-amber-700 dark:text-amber-300">قيد الموافقة</span>
                          ) : (
                            <span className="text-emerald-700 dark:text-emerald-400">مفعّل</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {member.status !== 'approved' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleUpdateMemberStatus(member, 'approved')}
                                className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-800 px-2.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{member.status === 'banned' ? 'فك الحظر' : 'اعتماد'}</span>
                              </button>
                            )}

                            {member.status !== 'banned' && !isSelf && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleUpdateMemberStatus(member, 'banned')}
                                className="inline-flex h-8 items-center gap-1 rounded-md border border-red-300 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/70 dark:text-red-400 dark:hover:bg-red-950/40"
                              >
                                <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>حظر</span>
                              </button>
                            )}

                            {!isSelf && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleToggleMemberRole(member)}
                                className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                {member.role === 'admin' ? (
                                  <>
                                    <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>تخفيض لعضو</span>
                                  </>
                                ) : (
                                  <>
                                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>ترقية لأدمن</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BROADCAST NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[400px_1fr]">
          <form
            onSubmit={handleCreateNotification}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111923]"
          >
            <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
              إرسال إشعار عام جديد
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              يظهر الإشعار في جرس التنبيهات أعلى الموقع لجميع الزوار والأعضاء.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="notif-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  عنوان الإشعار
                </label>
                <input
                  id="notif-title"
                  type="text"
                  required
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="مثال: افتتاح مسابقة التصوير الجوي ٢٠٢٦"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                />
              </div>

              <div>
                <label
                  htmlFor="notif-msg"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  نص الرسالة
                </label>
                <textarea
                  id="notif-msg"
                  rows={4}
                  required
                  value={notifMessage}
                  onChange={(e) => setNotifMessage(e.target.value)}
                  placeholder="اكتب تفاصيل الإعلان أو التوجيه للمصورين والزوار..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                disabled={savingNotif}
                className="h-10 w-full rounded-lg bg-emerald-800 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
              >
                {savingNotif ? 'جارٍ النشر...' : 'نشر الإشعار العام'}
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111923]">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                الإشعارات المنشورة ({formatArabicNumber(notifications.length)})
              </h2>
            </div>

            {notifications.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                لا توجد إشعارات عامة منشورة حتى الآن.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                {notifications.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-4 p-5">
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.message}
                      </p>
                      <p className="mt-1.5 font-mono text-[11px] text-slate-400 tabular-nums">
                        {new Date(item.created_at).toLocaleString('ar-IQ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleDeleteNotification(item.id)}
                      aria-label={`حذف الإشعار ${item.title}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/70 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SITE SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-6 max-w-2xl rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111923]"
        >
          <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
            الإعدادات العامة للمنصة
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            التحكم بالشريط الإعلاني العلوي وبوابة تسجيل الأعضاء الجدد.
          </p>

          <div className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="settings-banner"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                نص الشريط الإعلاني العلوي (announcement_banner)
              </label>
              <input
                id="settings-banner"
                type="text"
                value={bannerText}
                onChange={(e) => setBannerText(e.target.value)}
                placeholder="اتركه فارغاً لإخفاء الشريط الإعلاني من أعلى الموقع..."
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  السماح بتسجيل الأعضاء الجدد (allow_registrations)
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  عند إيقاف هذا الخيار، يُغلق نموذج إنشاء الحسابات الجديدة مؤقتاً.
                </p>
              </div>
              <input
                type="checkbox"
                checked={allowRegistrations}
                onChange={(e) => setAllowRegistrations(e.target.checked)}
                aria-label="السماح بتسجيل الأعضاء الجدد"
                className="h-5 w-5 cursor-pointer rounded border-slate-300 text-emerald-800 focus:ring-emerald-700 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="h-10 rounded-lg bg-emerald-800 px-6 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              {savingSettings ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
