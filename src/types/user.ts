import type { Timestamp } from 'firebase/firestore';

export interface DiscordInfo {
  id: string;
  username: string;
  avatar?: string | null;
  discriminator?: string | null;
  connectedAt?: Timestamp | Date | null;
}

export interface TetrioGameAccount {
  gameId: 'tetrio';
  username: string;
  userId?: string | null;
  country?: string | null;
  avatarUrl?: string | null;
  rank: string | null;
  tr: number | null;
  gxe?: number | null;
  gamesPlayed?: number | null;
  apm?: number | null;
  pps?: number | null;
  vs?: number | null;
  linkedFrom?: string;
  updatedAt?: Timestamp | Date | null;
}

export interface GameAccountsMap {
  tetrio?: TetrioGameAccount;
  [gameId: string]: TetrioGameAccount | undefined;
}

export interface UserBadgeRecord {
  dateAwarded?: Timestamp | Date | null;
  awardedBy?: string;
  reason?: string;
}

export interface UserProfile {
  /** Firestore document ID (usually matches uid, may be auto-generated in legacy docs) */
  docId: string;
  /** Firebase Auth UID */
  uid: string;
  email: string;
  nombre: string;
  displayName?: string;
  photoURL?: string | null;
  photoData?: string | null;
  hasCustomPhoto?: boolean;
  photoCompressed?: boolean;
  bannerId?: string | null;
  puntos: number;
  victorias: number;
  torneos?: string[] | Record<string, unknown>;
  torneosJugados?: string[];
  badges?: Record<string, UserBadgeRecord | boolean>;
  isHost?: boolean;
  discord?: DiscordInfo | null;
  gameAccounts?: GameAccountsMap;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
  ultimoLogin?: Timestamp | Date | null;
  fechaRegistro?: Timestamp | Date | null;
}

export interface LeaderboardEntry {
  uid: string;
  docId: string;
  nombre: string;
  photoURL: string | null;
  puntos: number;
  victorias: number;
  badgesCount: number;
  bannerId: string | null;
  bannerImageUrl: string | null;
  rank: number;
  createdAtSeconds: number;
}
