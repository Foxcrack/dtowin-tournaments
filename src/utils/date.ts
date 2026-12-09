import type { Timestamp } from 'firebase/firestore';
import { TIMEZONE_LABELS } from '@/config/constants';
import type { Tournament } from '@/types/tournament';

export type FirestoreDateValue =
  | Timestamp
  | Date
  | string
  | { seconds: number; nanoseconds?: number }
  | null
  | undefined;

export function toDate(value: FirestoreDateValue): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof value === 'object') {
    if ('toDate' in value && typeof value.toDate === 'function') {
      const d = value.toDate();
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if ('seconds' in value && typeof value.seconds === 'number') {
      return new Date(value.seconds * 1000);
    }
  }
  return null;
}

export function getTournamentDate(tournament: Pick<Tournament, 'fechaHora' | 'fecha' | 'hora'>): Date | null {
  const fromFechaHora = toDate(tournament.fechaHora);
  if (fromFechaHora) return fromFechaHora;

  const fromFecha = toDate(tournament.fecha);
  if (fromFecha) {
    if (tournament.hora && /^\d{1,2}:\d{2}/.test(tournament.hora)) {
      const [hours, minutes] = tournament.hora.split(':').map(Number);
      const combined = new Date(fromFecha);
      combined.setHours(hours || 0, minutes || 0, 0, 0);
      return combined;
    }
    return fromFecha;
  }

  return null;
}

export function getUserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function getTimeZoneLabel(timeZone?: string): string {
  const tz = timeZone || getUserTimeZone();
  return TIMEZONE_LABELS[tz] || tz;
}

export function formatDateTimeLocal(
  value: FirestoreDateValue,
  options?: Intl.DateTimeFormatOptions,
  locale: 'es-ES' | 'en-US' = 'es-ES',
): string {
  const date = toDate(value);
  if (!date) return locale === 'en-US' ? 'Date TBA' : 'Fecha por confirmar';

  return date.toLocaleString(locale, {
    timeZone: getUserTimeZone(),
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    ...options,
  });
}

export function formatDateOnly(
  value: FirestoreDateValue,
  locale: 'es-ES' | 'en-US' = 'es-ES',
): string {
  const date = toDate(value);
  if (!date) return locale === 'en-US' ? 'No date' : 'Sin fecha';

  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** Converts a Date into `YYYY-MM-DDTHH:mm` string for `<input type="datetime-local">` */
export function toDateTimeLocalInputValue(date: Date | null): string {
  if (!date) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
