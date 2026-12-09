import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Gamepad2, MessageSquare } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatTetrioRank, getTetrioRankIconUrl } from '@/services/tetrioService';
import type { Tournament, TournamentRegistration } from '@/types/tournament';
import { formatDateTimeLocal } from '@/utils/date';
import { DEFAULT_LOGO_URL } from '@/utils/format';

interface ParticipantsModalProps {
  tournament: Tournament | null;
  participants: TournamentRegistration[];
  onClose: () => void;
}

type TabFilter = 'todos' | 'confirmados' | 'pendientes';

export function ParticipantsModal({
  tournament,
  participants,
  onClose,
}: ParticipantsModalProps) {
  const { user } = useAuth();
  const { t, dateLocale } = useLanguage();
  const [tab, setTab] = useState<TabFilter>('todos');

  const confirmed = useMemo(
    () => participants.filter((p) => p.asistenciaConfirmada),
    [participants],
  );
  const pending = useMemo(
    () => participants.filter((p) => !p.asistenciaConfirmada),
    [participants],
  );

  const visibleList = tab === 'confirmados' ? confirmed : tab === 'pendientes' ? pending : participants;

  if (!tournament) return null;

  return (
    <Modal
      open={Boolean(tournament)}
      onClose={onClose}
      title={t('participants.title')}
      subtitle={tournament.nombre}
      size="lg"
    >
      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-3 text-center">
          <p className="text-xs font-medium text-blue-300">{t('participants.total')}</p>
          <p className="mt-0.5 text-2xl font-bold text-white">{participants.length}</p>
        </div>
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-center">
          <p className="text-xs font-medium text-emerald-300">{t('participants.confirmed')}</p>
          <p className="mt-0.5 text-2xl font-bold text-white">{confirmed.length}</p>
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-center">
          <p className="text-xs font-medium text-amber-300">{t('participants.pending')}</p>
          <p className="mt-0.5 text-2xl font-bold text-white">{pending.length}</p>
        </div>
      </div>

      <div className="mb-4 flex gap-2 border-b border-white/10 pb-3">
        {(
          [
            { id: 'todos', label: `${t('common.all')} (${participants.length})` },
            { id: 'confirmados', label: `${t('participants.confirmed')} (${confirmed.length})` },
            { id: 'pendientes', label: `${t('participants.pending')} (${pending.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === item.id
                ? 'bg-blue-600 text-white'
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visibleList.length === 0 ? (
        <div className="rounded-xl border border-white/5 bg-white/5 py-10 text-center text-sm text-slate-400">
          {t('participants.empty')}
        </div>
      ) : (
        <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
          {visibleList.map((p, index) => {
            const rankIcon = p.gameRankIconUrl || getTetrioRankIconUrl(p.gameRank);
            const isSelf = user?.uid === p.userId;

            return (
              <div
                key={p.id}
                className="flex flex-col gap-3 rounded-xl border border-white/10 bg-slate-900/70 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/5 text-xs font-bold text-slate-400">
                    {index + 1}
                  </span>
                  <img
                    src={p.userPhoto || DEFAULT_LOGO_URL}
                    alt={p.userName}
                    className="h-10 w-10 shrink-0 rounded-full border border-white/15 object-cover"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/perfil?uid=${encodeURIComponent(p.userId)}`}
                        onClick={onClose}
                        className="truncate text-sm font-semibold text-white hover:text-blue-400"
                      >
                        {p.userName}
                      </Link>
                      {isSelf && (
                        <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[10px] font-bold text-blue-300">
                          {t('participants.you')}
                        </span>
                      )}
                      {p.asistenciaConfirmada ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          {t('participants.confirmedBadge')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          <Clock className="h-3 w-3" />
                          {t('participants.pendingBadge')}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <Gamepad2 className="h-3.5 w-3.5 text-blue-400" />
                        {p.gameUsername}
                      </span>
                      {p.gameRank && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-200">
                          {rankIcon && (
                            <img src={rankIcon} alt={p.gameRank} className="h-3.5 w-3.5" />
                          )}
                          {formatTetrioRank(p.gameRank)}
                          {typeof p.gameTr === 'number' && p.gameTr >= 0 && (
                            <span className="text-indigo-300/80">· {p.gameTr.toFixed(0)} TR</span>
                          )}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5 text-indigo-400" />
                        {p.discordUsername}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right text-[11px] text-slate-500">
                  {p.fechaInscripcion && (
                    <p>
                      {t('participants.registeredAt')}{' '}
                      {formatDateTimeLocal(p.fechaInscripcion, undefined, dateLocale)}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
