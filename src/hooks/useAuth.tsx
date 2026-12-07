import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type { UserProfile } from '../types/gallery';

interface AuthActionResult {
  ok: boolean;
  error?: string;
  notice?: string;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  bannedNotice: string | null;
  isAdmin: boolean;
  isBanned: boolean;
  clearBannedNotice: () => void;
  refreshProfile: () => Promise<UserProfile | null>;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
    allowRegistrations: boolean
  ) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const BANNED_ARABIC_MESSAGE =
  'تم تقييد هذا الحساب وحظره من قبل الإدارة. لا يمكنك تسجيل الدخول أو التفاعل حالياً.';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [bannedNotice, setBannedNotice] = useState<string | null>(null);

  const fetchOrCreateProfile = useCallback(
    async (authUser: User): Promise<UserProfile | null> => {
      if (!supabase) return null;

      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, status, avatar_url, created_at')
        .eq('id', authUser.id)
        .maybeSingle();

      if (error) {
        return null;
      }

      if (data) {
        return data as UserProfile;
      }

      // If no profile row exists yet (e.g. DB trigger not installed), initialize a default user profile
      const fallbackName =
        (authUser.user_metadata?.full_name as string | undefined)?.trim() ||
        authUser.email?.split('@')[0] ||
        'عضو جديد';

      const newProfile = {
        id: authUser.id,
        email: authUser.email ?? '',
        full_name: fallbackName,
        role: 'user' as const,
        status: 'approved' as const,
        avatar_url: (authUser.user_metadata?.avatar_url as string | undefined) ?? null,
      };

      const { data: inserted } = await supabase
        .from('profiles')
        .upsert(newProfile, { onConflict: 'id' })
        .select('id, email, full_name, role, status, avatar_url, created_at')
        .maybeSingle();

      return (inserted as UserProfile | null) ?? newProfile;
    },
    []
  );

  const hydrateSession = useCallback(
    async (nextSession: Session | null) => {
      if (!supabase || !nextSession?.user) {
        setSession(null);
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      const loadedProfile = await fetchOrCreateProfile(nextSession.user);

      // Strictly block banned accounts on session load or sign-in
      if (loadedProfile?.status === 'banned') {
        await supabase.auth.signOut();
        setSession(null);
        setUser(null);
        setProfile(null);
        setBannedNotice(BANNED_ARABIC_MESSAGE);
        setLoading(false);
        return;
      }

      setSession(nextSession);
      setUser(nextSession.user);
      setProfile(loadedProfile);
      setLoading(false);
    },
    [fetchOrCreateProfile]
  );

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        void hydrateSession(data.session);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        void hydrateSession(nextSession);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [hydrateSession]);

  const refreshProfile = useCallback(async () => {
    if (!user) return null;
    const loaded = await fetchOrCreateProfile(user);
    if (loaded?.status === 'banned' && supabase) {
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
      setProfile(null);
      setBannedNotice(BANNED_ARABIC_MESSAGE);
      return null;
    }
    setProfile(loaded);
    return loaded;
  }, [fetchOrCreateProfile, user]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { ok: false, error: 'لم يتم إعداد الاتصال بقاعدة بيانات Supabase بعد.' };
      }
      setBannedNotice(null);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return {
          ok: false,
          error:
            error.message === 'Invalid login credentials'
              ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
              : error.message === 'Email not confirmed'
                ? 'يرجى تأكيد بريدك الإلكتروني أولاً قبل تسجيل الدخول.'
                : 'تعذّر تسجيل الدخول. تحقق من بياناتك وحاول مجدداً.',
        };
      }

      if (data.user) {
        const loadedProfile = await fetchOrCreateProfile(data.user);
        if (loadedProfile?.status === 'banned') {
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setProfile(null);
          setBannedNotice(BANNED_ARABIC_MESSAGE);
          return { ok: false, error: BANNED_ARABIC_MESSAGE };
        }
        setProfile(loadedProfile);
      }

      return { ok: true };
    },
    [fetchOrCreateProfile]
  );

  const signUp = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      allowRegistrations: boolean
    ): Promise<AuthActionResult> => {
      if (!supabase) {
        return { ok: false, error: 'لم يتم إعداد الاتصال بقاعدة بيانات Supabase بعد.' };
      }

      if (!allowRegistrations) {
        return {
          ok: false,
          error: 'التسجيل للأعضاء الجدد متوقف حالياً من قبل إدارة الموقع.',
        };
      }

      // Double-check live site_settings before creating the account
      const { data: liveSettings } = await supabase
        .from('site_settings')
        .select('allow_registrations')
        .limit(1)
        .maybeSingle();

      if (liveSettings && liveSettings.allow_registrations === false) {
        return {
          ok: false,
          error: 'التسجيل للأعضاء الجدد متوقف حالياً من قبل إدارة الموقع.',
        };
      }

      const cleanName = fullName.trim();
      const cleanEmail = email.trim();

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
          },
        },
      });

      if (error) {
        return {
          ok: false,
          error: error.message.toLowerCase().includes('already registered')
            ? 'هذا البريد الإلكتروني مسجل مسبقاً. جرّب تسجيل الدخول.'
            : 'تعذّر إنشاء الحساب. تأكد من صحة البريد الإلكتروني وقوة كلمة المرور.',
        };
      }

      if (data.user) {
        await supabase.from('profiles').upsert(
          {
            id: data.user.id,
            email: cleanEmail,
            full_name: cleanName,
            role: 'user',
            status: 'approved',
          },
          { onConflict: 'id' }
        );
      }

      if (!data.session) {
        return {
          ok: true,
          notice:
            'تم إنشاء الحساب بنجاح. يرجى التحقق من بريدك الإلكتروني لتأكيد الحساب ثم تسجيل الدخول.',
        };
      }

      return { ok: true, notice: 'تم إنشاء الحساب وتسجيل الدخول بنجاح.' };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const isBanned = profile?.status === 'banned';
  const isAdmin = Boolean(user && profile?.role === 'admin' && !isBanned);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        bannedNotice,
        isAdmin,
        isBanned,
        clearBannedNotice: () => setBannedNotice(null),
        refreshProfile,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
