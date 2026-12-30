export type ResolvedVideo =
  | { kind: 'iframe'; src: string }
  | { kind: 'video'; src: string };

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
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_\-]{6,20}$/.test(v)) {
        return {
          kind: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${v}?rel=0&autoplay=1`,
        };
      }
      const shortsMatch = url.pathname.match(/^\/(shorts|embed)\/([a-zA-Z0-9_\-]{6,20})/);
      if (shortsMatch) {
        return {
          kind: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${shortsMatch[2]}?rel=0&autoplay=1`,
        };
      }
    }

    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^[a-zA-Z0-9_\-]{6,20}$/.test(id)) {
        return {
          kind: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1`,
        };
      }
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
