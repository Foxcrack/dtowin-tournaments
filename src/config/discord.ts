export const DISCORD_CONFIG = {
  CLIENT_ID: import.meta.env.VITE_DISCORD_CLIENT_ID || '1493118118950604910',
  FUNCTION_URL:
    import.meta.env.VITE_DISCORD_FUNCTION_URL ||
    'https://dtowin-tournaments.netlify.app/.netlify/functions/discord',
  getRedirectUri: (): string => {
    if (import.meta.env.VITE_DISCORD_REDIRECT_URI) {
      return import.meta.env.VITE_DISCORD_REDIRECT_URI;
    }
    const base = import.meta.env.BASE_URL || '/';
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;
    return `${window.location.origin}${normalizedBase}discord-callback`;
  },
  SCOPES: ['identify'] as const,
};
