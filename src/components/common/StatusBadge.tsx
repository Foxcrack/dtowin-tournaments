import type { TournamentStatus } from '@/types/tournament';
import { useLanguage } from '@/contexts/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';

const STATUS_STYLES: Record<TournamentStatus, string> = {
  'En Progreso': 'border-red-500/40 bg-red-500/15 text-red-300',
  Abierto: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  'Check In': 'border-violet-500/40 bg-violet-500/15 text-violet-300',
  Próximamente: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  Finalizado: 'border-slate-500/40 bg-slate-500/15 text-slate-300',
};

const STATUS_KEYS: Record<TournamentStatus, TranslationKey> = {
  'En Progreso': 'status.En Progreso',
  Abierto: 'status.Abierto',
  'Check In': 'status.Check In',
  Próximamente: 'status.Próximamente',
  Finalizado: 'status.Finalizado',
};

export function StatusBadge({ status }: { status: TournamentStatus | string }) {
  const { t } = useLanguage();
  const style =
    STATUS_STYLES[status as TournamentStatus] || 'border-blue-500/40 bg-blue-500/15 text-blue-300';
  const key = STATUS_KEYS[status as TournamentStatus];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${style}`}
    >
      {status === 'En Progreso' && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
      )}
      {key ? t(key) : status}
    </span>
  );
}
