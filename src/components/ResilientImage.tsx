import { useState } from 'react';
import { Camera } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'eager' | 'lazy';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-200 via-stone-100 to-slate-200 dark:from-slate-900 dark:via-slate-800 dark:to-slate-950 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
          <Camera className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="max-w-[22ch] text-xs font-medium text-slate-600 dark:text-slate-300 line-clamp-2">
          {fallbackTitle || alt}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-90'}`}
    />
  );
}
