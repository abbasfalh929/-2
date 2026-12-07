import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const GALLERY_BUCKET = 'gallery-images';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured: boolean =
  isValidHttpUrl(rawUrl) && rawAnonKey.length > 0;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Extracts the storage object path inside the `gallery-images` bucket
 * from either an explicit storagePath or a Supabase public storage URL.
 */
export function extractGalleryStoragePath(
  storagePath?: string | null,
  imageUrl?: string | null
): string | null {
  if (storagePath && storagePath.trim()) {
    return storagePath.trim().replace(/^\/+/, '');
  }
  if (!imageUrl) return null;
  const marker = `/storage/v1/object/public/${GALLERY_BUCKET}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  const extracted = imageUrl.slice(idx + marker.length).split('?')[0];
  return extracted ? decodeURIComponent(extracted) : null;
}

/**
 * Validates that a user-provided URL uses a safe http/https or relative image path.
 */
export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  if (trimmed.startsWith('data:image/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
