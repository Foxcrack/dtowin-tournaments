/** Resolves a public asset path respecting Vite's configured `BASE_URL` */
export function assetPath(relativePath: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
  return `${cleanBase}${cleanPath}`;
}

export const DEFAULT_LOGO_URL = assetPath('images/dtowin.png');
export const DEFAULT_MASCOT_URL = assetPath('images/Foxpica.png');

export function resolveDisplayName(data: {
  nombre?: string | null;
  displayName?: string | null;
  email?: string | null;
}): string {
  const candidates = [data.nombre, data.displayName, data.email?.split('@')[0]];
  for (const candidate of candidates) {
    if (
      candidate &&
      candidate.trim() !== '' &&
      candidate.toLowerCase() !== 'undefined' &&
      candidate.toLowerCase() !== 'null'
    ) {
      return candidate.trim();
    }
  }
  return 'Jugador';
}

export function resolveUserPhoto(data: {
  photoURL?: string | null;
  photoData?: string | null;
}): string {
  return data.photoURL || data.photoData || DEFAULT_LOGO_URL;
}

export function resolveImageSource(data?: {
  imageUrl?: string | null;
  imageData?: string | null;
  url?: string | null;
} | null): string | null {
  if (!data) return null;
  return data.imageData || data.imageUrl || null;
}

export function countUserBadges(badges: unknown): number {
  if (!badges) return 0;
  if (typeof badges === 'number') return badges;
  if (typeof badges === 'object') return Object.keys(badges as Record<string, unknown>).length;
  return 0;
}

export function extractChallongeSlug(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/challonge\.com\/(?:[a-z]{2}\/)?([a-zA-Z0-9_-]+)/i);
  return match ? match[1] : null;
}

export function isValidHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeExternalUrl(raw?: string | null, defaultPrefix?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.includes('.')) return `https://${trimmed}`;
  if (defaultPrefix) return `${defaultPrefix}${trimmed.replace(/^[@/]+/, '')}`;
  return `https://${trimmed}`;
}
