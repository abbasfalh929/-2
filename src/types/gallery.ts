export type PhotoCategory =
  | 'الكل'
  | 'مناسبات وفعاليات'
  | 'معالم وعمارة'
  | 'تصوير جوي'
  | 'توثيق ومجتمع'
  | 'طبيعة';

export type AssignableCategory = Exclude<PhotoCategory, 'الكل'>;

export type ViewMode = 'photos' | 'albums';

export type AppSection = 'gallery' | 'admin';

export type UserRole = 'admin' | 'user';
export type AccountStatus = 'pending' | 'approved' | 'banned';
export type PhotoModerationStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: AccountStatus;
  avatar_url?: string | null;
  created_at?: string;
}

export interface ExifMetadata {
  camera: string;
  lens: string;
  aperture: string;
  shutterSpeed: string;
  iso: string;
  dimensions: string;
}

export interface PhotoItem {
  id: string;
  accessionCode: string;
  title: string;
  description: string;
  imageUrl: string;
  category: AssignableCategory;
  album: string;
  date: string;
  isoDate: string;
  location: string;
  photographer: string;
  photographerId?: string | null;
  storagePath?: string | null;
  status?: PhotoModerationStatus;
  tags: string[];
  views: number;
  downloads: number;
  likesCount?: number;
  featured?: boolean;
  isFromSupabase?: boolean;
  aspectClass?: string;
  imageFilterClass?: string;
  objectPositionClass?: string;
  canvasFilter?: string;
  exif: ExifMetadata;
}

export interface AlbumSummary {
  name: string;
  coverPhoto: PhotoItem;
  photos: PhotoItem[];
  primaryCategory: AssignableCategory;
  latestDate: string;
  location: string;
  totalViews: number;
  totalDownloads: number;
}

export interface PhotoComment {
  id: string;
  photo_id: string;
  user_id: string;
  author_name: string;
  body: string;
  created_at: string;
}

export interface DirectMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  sender_name: string;
  receiver_name: string;
  body: string;
  is_read?: boolean;
  created_at: string;
}

export interface SiteNotification {
  id: string;
  title: string;
  message: string;
  created_at: string;
  created_by?: string | null;
}

export interface SiteSettings {
  id?: string | number;
  announcement_banner: string;
  allow_registrations: boolean;
  updated_at?: string;
}
