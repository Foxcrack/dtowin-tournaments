import type { Timestamp } from 'firebase/firestore';

export type TournamentStatus =
  | 'Próximamente'
  | 'Abierto'
  | 'Check In'
  | 'En Progreso'
  | 'Finalizado';

export interface TournamentPointsConfig {
  1: number;
  2: number;
  3: number;
}

export interface ChallongeConfig {
  url: string;
  slug: string;
  username?: string;
  apiKey?: string;
  linkedAt?: Timestamp | Date | null;
  status?: string;
}

export interface Tournament {
  id: string;
  nombre: string;
  descripcion: string;
  juego: string;
  rankCap?: string | null;
  estado: TournamentStatus;
  visible: boolean;
  fechaHora?: Timestamp | Date | string | null;
  /** Legacy date field preserved for read compatibility */
  fecha?: Timestamp | Date | string | null;
  /** Legacy time field preserved for read compatibility */
  hora?: string | null;
  capacidad?: number | null;
  bannerId?: string | null;
  /** Direct fallback URL in legacy docs */
  banner?: string | null;
  bracketsLink?: string;
  twitchLink?: string;
  discordLink?: string;
  puntosPosicion?: TournamentPointsConfig;
  challonge?: ChallongeConfig | null;
  linkedToChallonge?: boolean;
  resultadosSincronizados?: boolean;
  fechaSincronizacion?: Timestamp | Date | null;
  participants?: string[];
  timeZoneCreador?: string;
  createdBy?: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface MatchPairing {
  contrarioId: string;
  contrario: string;
  contrarioGameUsername?: string;
  puntosPropio: number;
  puntosContrario: number;
  resultado: 'ganó' | 'perdió' | 'empate';
  fecha: string;
}

export interface TournamentRegistration {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  userPhoto?: string;
  juego?: string;
  gameUsername: string;
  discordUsername: string;
  gameRank?: string | null;
  gameRankIconUrl?: string | null;
  gameTr?: number | null;
  torneoId: string;
  estado: 'inscrito' | 'desinscrito';
  asistenciaConfirmada: boolean;
  puntos: number;
  posicion?: number | string | null;
  victorias?: number;
  derrotas?: number;
  emparejamientos?: MatchPairing[];
  challongeSync?: boolean;
  fechaInscripcion?: Timestamp | Date | null;
  fechaConfirmacion?: Timestamp | Date | null;
  fechaDesinscripcion?: Timestamp | Date | null;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface TournamentFormInput {
  nombre: string;
  descripcion: string;
  juego: string;
  rankCap: string;
  fechaHoraLocal: string;
  capacidad: number | null;
  estado: TournamentStatus;
  puntos1: number;
  puntos2: number;
  puntos3: number;
  bannerId: string | null;
  bracketsLink: string;
  twitchLink: string;
  discordLink: string;
  visible: boolean;
  challongeUrl: string;
  challongeUsername: string;
  challongeApiKey: string;
  badges: {
    first: string;
    second: string;
    top3: string;
    all: string;
  };
}
