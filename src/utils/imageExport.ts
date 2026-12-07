import type { PhotoItem } from '../types/gallery';

/**
 * Downloads a gallery photo cleanly as a JPEG file.
 * If the item specifies a darkroom canvasFilter (e.g. monochrome archival plate),
 * it bakes the filter onto an offscreen canvas before triggering download.
 */
export async function downloadPhotoAsset(photo: PhotoItem): Promise<boolean> {
  const safeSlug = photo.accessionCode.toLowerCase().replace(/[^a-z0-9-_]/g, '');
  const filename = `${safeSlug || 'archive-photo'}.jpg`;

  try {
    // Attempt canvas render so darkroom filters (e.g. monochrome) are preserved
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = photo.imageUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 1600;
    canvas.height = img.naturalHeight || 1066;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (photo.canvasFilter) {
        ctx.filter = photo.canvasFilter;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      triggerAnchorDownload(dataUrl, filename);
      return true;
    }
  } catch {
    // Fallback for CORS-restricted external URLs pasted by users
  }

  try {
    const response = await fetch(photo.imageUrl);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    triggerAnchorDownload(blobUrl, filename);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
    return true;
  } catch {
    // Direct anchor download fallback
    triggerAnchorDownload(photo.imageUrl, filename);
    return true;
  }
}

function triggerAnchorDownload(href: string, filename: string) {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Copies text to clipboard with an iframe-safe fallback.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
