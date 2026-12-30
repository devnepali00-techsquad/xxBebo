export type ResolvedVideo =
  | { kind: 'iframe'; src: string }
  | { kind: 'video'; src: string };

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB before compression

const localThumbnailPreviewCache = new Map<string, string>();

export function extractThumbnailIdFromPath(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const match = trimmed.match(/^\/api\/thumbnails\/([a-zA-Z0-9_\-]{1,128})$/);
  return match ? match[1] : null;
}

export function setCachedThumbnailPreview(apiPath: string, dataUrl: string): void {
  if (!apiPath || !dataUrl.startsWith('data:image/')) return;
  if (localThumbnailPreviewCache.size >= 40) {
    const oldest = localThumbnailPreviewCache.keys().next().value;
    if (oldest) localThumbnailPreviewCache.delete(oldest);
  }
  localThumbnailPreviewCache.set(apiPath.trim(), dataUrl);
}

export function getCachedThumbnailPreview(apiPath?: string): string | null {
  if (!apiPath) return null;
  return localThumbnailPreviewCache.get(apiPath.trim()) || null;
}

export function isSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildWebsiteScreenshotUrl(raw?: string): string | null {
  const safe = isSafeExternalUrl(raw);
  if (!safe) return null;
  const url = `https://image.thum.io/get/width/1200/crop/675/noanimate/${safe}`;
  return url.length <= 600 ? url : null;
}

export function extractYouTubeId(raw?: string): string | null {
  const safe = isSafeExternalUrl(raw);
  if (!safe) return null;

  try {
    const url = new URL(safe);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_\-]{6,20}$/.test(v)) {
        return v;
      }
      const pathMatch = url.pathname.match(/^\/(shorts|embed)\/([a-zA-Z0-9_\-]{6,20})/);
      if (pathMatch) {
        return pathMatch[2];
      }
    }

    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^[a-zA-Z0-9_\-]{6,20}$/.test(id)) {
        return id;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function getYouTubeThumbnailUrls(
  raw?: string
): { maxres: string; hq: string } | null {
  const id = extractYouTubeId(raw);
  if (!id) return null;
  return {
    maxres: `https://img.youtube.com/vi/${id}/maxresdefault.jpg`,
    hq: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
  };
}

export function getYouTubeFallbackThumbnail(imageUrl?: string): string | null {
  if (!imageUrl) return null;
  const match = imageUrl.match(
    /^https:\/\/img\.youtube\.com\/vi\/([a-zA-Z0-9_\-]{6,20})\/maxresdefault\.jpg$/i
  );
  if (!match) return null;
  return `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`;
}

export function resolveVideoEmbed(raw?: string): ResolvedVideo | null {
  const safe = isSafeExternalUrl(raw);
  if (!safe) return null;

  try {
    const url = new URL(safe);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    // Direct HTML5 video files
    if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url.pathname)) {
      return { kind: 'video', src: safe };
    }

    // YouTube watch / shorts / embed / youtu.be
    const ytId = extractYouTubeId(safe);
    if (ytId) {
      return {
        kind: 'iframe',
        src: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&autoplay=1`,
      };
    }

    // Vimeo
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const match = url.pathname.match(/(\d{6,14})/);
      if (match) {
        return {
          kind: 'iframe',
          src: `https://player.vimeo.com/video/${match[1]}?autoplay=1`,
        };
      }
    }

    return null;
  } catch {
    return null;
  }
}

export interface CompressedImageResult {
  blob: Blob;
  ext: 'webp' | 'jpg';
  contentType: 'image/webp' | 'image/jpeg';
}

export interface CompressedBase64Result {
  base64: string;
  contentType: 'image/webp' | 'image/jpeg';
}

export const MAX_THUMBNAIL_BASE64_LENGTH = 400_000;

function blobToRawBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Failed to encode compressed image.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read compressed image.'));
    reader.readAsDataURL(blob);
  });
}

export async function compressImageToBase64(
  file: File,
  maxBase64Length = MAX_THUMBNAIL_BASE64_LENGTH
): Promise<CompressedBase64Result> {
  const attempts: { maxWidth: number; quality: number }[] = [
    { maxWidth: 960, quality: 0.78 },
    { maxWidth: 800, quality: 0.68 },
    { maxWidth: 640, quality: 0.6 },
    { maxWidth: 480, quality: 0.52 },
  ];

  for (const attempt of attempts) {
    const { blob, contentType } = await compressImageToBlob(
      file,
      attempt.maxWidth,
      attempt.quality
    );
    const base64 = await blobToRawBase64(blob);
    if (base64.length >= 100 && base64.length <= maxBase64Length) {
      return { base64, contentType };
    }
  }

  throw new Error(
    'This image is too complex to fit in free storage. Please pick a simpler or smaller JPG/WebP image.'
  );
}

export async function compressImageToBlob(
  file: File,
  maxWidth = 1280,
  quality = 0.84
): Promise<CompressedImageResult> {
  const lowerName = (file.name || '').toLowerCase();
  const hasAllowedExt =
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.webp');

  const isAllowedType =
    ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number]) ||
    (!file.type && hasAllowedExt);

  if (!isAllowedType) {
    throw new Error('Please choose a JPG, PNG, or WebP image.');
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Image is too large. Please pick a file under 10 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Could not read the selected image.'));
      element.src = objectUrl;
    });

    const sourceWidth = img.naturalWidth || img.width;
    const sourceHeight = img.naturalHeight || img.height;
    if (!sourceWidth || !sourceHeight) {
      throw new Error('Selected image has invalid dimensions.');
    }

    const scale = sourceWidth > maxWidth ? maxWidth / sourceWidth : 1;
    const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
    const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image compression is not available in this browser.');
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const webpBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/webp', quality);
    });

    if (webpBlob && webpBlob.type === 'image/webp' && webpBlob.size > 0) {
      return { blob: webpBlob, ext: 'webp', contentType: 'image/webp' };
    }

    const jpegBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
    });

    if (jpegBlob && jpegBlob.size > 0) {
      return { blob: jpegBlob, ext: 'jpg', contentType: 'image/jpeg' };
    }

    throw new Error('Failed to compress the selected image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
