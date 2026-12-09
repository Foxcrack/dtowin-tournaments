import type { TournamentStatus } from '@/types/tournament';

const envAdminUids = (import.meta.env.VITE_ADMIN_UIDS || 'dvblFee1ZnVKJNWBOR22tSAsNet2')
  .split(',')
  .map((uid: string) => uid.trim())
  .filter(Boolean);

export const ADMIN_UIDS: readonly string[] = envAdminUids;

export const TOURNAMENT_STATUSES: readonly TournamentStatus[] = [
  'Próximamente',
  'Abierto',
  'Check In',
  'En Progreso',
  'Finalizado',
] as const;

export const TETRIO_RANK_ORDER = [
  'z',
  'd',
  'd+',
  'c-',
  'c',
  'c+',
  'b-',
  'b',
  'b+',
  'a-',
  'a',
  'a+',
  's-',
  's',
  's+',
  'ss',
  'u',
  'x',
  'x+',
] as const;

export type TetrioRank = (typeof TETRIO_RANK_ORDER)[number];

export const TETRIO_RANK_CAP_OPTIONS = TETRIO_RANK_ORDER.filter((r) => r !== 'z');

export const ENABLED_GAMES = [
  {
    id: 'tetrio',
    name: 'TETR.IO',
    iconUrl: 'https://tetr.io/res/favicon.ico',
    usernamePlaceholder: 'Ej: osk',
    helpText: 'Vincula tu cuenta pública de TETR.IO usando tu nombre de usuario exacto.',
  },
] as const;

export const TETRIO_API_ENDPOINTS = [
  '/.netlify/functions/tetrio',
  '/api/tetrio',
  import.meta.env.VITE_TETRIO_API_URL || 'https://dtowin-tournaments.netlify.app/.netlify/functions/tetrio',
] as const;

export const FIREBASE_FUNCTIONS_BASE_URL =
  import.meta.env.VITE_FIREBASE_FUNCTIONS_URL ||
  'https://us-central1-dtowin-tournament.cloudfunctions.net';

export const BADGE_ICON_OPTIONS = [
  { value: 'trophy', label: 'Trofeo' },
  { value: 'medal', label: 'Medalla' },
  { value: 'star', label: 'Estrella' },
  { value: 'award', label: 'Premio' },
  { value: 'crown', label: 'Corona' },
  { value: 'shield', label: 'Escudo' },
  { value: 'flame', label: 'Fuego' },
  { value: 'zap', label: 'Rayo' },
  { value: 'gem', label: 'Gema' },
  { value: 'sparkles', label: 'Chispas' },
] as const;

export const TIMEZONE_LABELS: Record<string, string> = {
  'America/Bogota': 'COT (Colombia)',
  'America/Mexico_City': 'CST (México)',
  'America/Argentina/Buenos_Aires': 'ART (Argentina)',
  'America/Santiago': 'CLT (Chile)',
  'America/Lima': 'PET (Perú)',
  'America/Caracas': 'VET (Venezuela)',
  'Europe/Madrid': 'CET (España)',
  'America/New_York': 'EST (EE. UU. Este)',
  'America/Los_Angeles': 'PST (EE. UU. Oeste)',
  'Europe/London': 'GMT (Reino Unido)',
};
