import type { Timestamp } from 'firebase/firestore';

export interface Badge {
  id: string;
  nombre: string;
  descripcion: string;
  color: string;
  icono: string;
  imageUrl?: string | null;
  imageData?: string | null;
  visible?: boolean;
  createdBy?: string;
  createdAt?: Timestamp | Date | null;
  updatedBy?: string;
  updatedAt?: Timestamp | Date | null;
}

export type TournamentBadgePosition = 'first' | 'second' | 'top3' | 'all';

export interface TournamentBadge {
  id: string;
  tournamentId: string;
  badgeId: string;
  position: TournamentBadgePosition;
  createdBy?: string;
  createdAt?: Timestamp | Date | null;
}
