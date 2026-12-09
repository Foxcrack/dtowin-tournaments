import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gamepad2,
  LogIn,
  MessageSquare,
  Shield,
  Trophy,
  Tv,
  UserMinus,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import type { Tournament, TournamentRegistration } from '@/types/tournament';
import { StatusBadge } from '@/components/common/StatusBadge';
import {
  subscribeToTournamentRegistrations,
  unregisterFromTournament,
  confirmTournamentCheckIn,
  cancelTournamentCheckIn,
} from '@/services/tournamentService';
import { formatTetrioRank } from '@/services/tetrioService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import { formatDateTimeLocal, getTimeZoneLabel, getTournamentDate } from '@/utils/date';
import { isValidHttpUrl } from '@/utils/format';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

interface TournamentCardProps {
  tournament: Tournament;
  bannerUrl: string | null;
  onRegisterClick: (tournament: Tournament) => void;
  onViewParticipants: (tournament: Tournament, participants: TournamentRegistration[]) => void;
}

export function TournamentCard({
  tournament,
  bannerUrl,
  onRegisterClick,
  onViewParticipants,
}: TournamentCardProps) {
  const { user, openAuthModal } = useAuth();
  const { t, dateLocale } = useLanguage();
  const { showToast } = useToast();

  const [participants, setParticipants] = useState<TournamentRegistration[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'unregister' | 'cancelCheckIn' | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToTournamentRegistrations(tournament.id, setParticipants);
    return () => unsubscribe();
  }, [tournament.id]);

  const userReg = user ? participants.find((p) => p.userId === user.uid) : undefined;
  const isRegistered = Boolean(userReg);
  const isCheckedIn = Boolean(userReg?.asistenciaConfirmada);
  const isFull = Boolean(tournament.capacidad && participants.length >= tournament.capacidad);

  const eventDate = getTournamentDate(tournament);
  const formattedDate = formatDateTimeLocal(eventDate, undefined, dateLocale);

  const handleConfirmCheckIn = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await confirmTournamentCheckIn(tournament, user.uid);
      showToast(t('card.checkInConfirmed', { name: tournament.nombre }), 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Check-in error',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmedDialogAction = async () => {
    if (!user || !confirmAction) return;
    setBusy(true);
    try {
      if (confirmAction === 'unregister') {
        await unregisterFromTournament(tournament.id, user.uid);
        showToast(t('card.unregistered', { name: tournament.nombre }), 'info');
      } else if (confirmAction === 'cancelCheckIn') {
        await cancelTournamentCheckIn(tournament, user.uid);
        showToast(t('card.checkInCanceled'), 'info');
      }
      setConfirmAction(null);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Action failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131829]/90 shadow-lg transition hover:border-blue-500/35 hover:shadow-blue-950/30">
        <div className="relative h-36 w-full overflow-hidden bg-gradient-to-br from-blue-950 via-slate-900 to-rose-950">
          {bannerUrl ? (
            <img
              src={bannerUrl}
              alt={tournament.nombre}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400">
              <Trophy className="h-9 w-9 text-blue-400/60" />
              <span className="text-xs font-medium text-slate-500">{t('card.noBanner')}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#131829] via-[#131829]/20 to-transparent" />
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={tournament.estado} />
            {tournament.juego === 'tetrio' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/30 bg-indigo-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200 backdrop-blur-sm">
                <Gamepad2 className="h-3 w-3" />
                TETR.IO
              </span>
            )}
            {tournament.rankCap && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 backdrop-blur-sm">
                <Shield className="h-3 w-3" />
                Max {formatTetrioRank(tournament.rankCap)}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <h4 className="line-clamp-1 text-lg font-bold text-white">{tournament.nombre}</h4>
          {tournament.descripcion && (
            <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">{tournament.descripcion}</p>
          )}

          <div className="mt-4 space-y-2 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-blue-400" />
              <span>{formattedDate}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span>{t('card.yourTimezone', { tz: getTimeZoneLabel() })}</span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2 font-medium text-slate-200">
                <Users className="h-4 w-4 text-emerald-400" />
                <span>
                  {participants.length}
                  {tournament.capacidad ? ` / ${tournament.capacidad}` : ''}{' '}
                  {t('card.participants')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onViewParticipants(tournament, participants)}
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-blue-300 transition hover:border-blue-500/40 hover:bg-blue-500/15"
              >
                {t('card.viewList')}
              </button>
            </div>

            {(isValidHttpUrl(tournament.twitchLink) || isValidHttpUrl(tournament.discordLink)) && (
              <div className="flex flex-wrap gap-2 pt-2">
                {isValidHttpUrl(tournament.twitchLink) && (
                  <a
                    href={tournament.twitchLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#9146FF]/40 bg-[#9146FF]/15 px-3 py-2 text-xs font-semibold text-purple-200 transition hover:bg-[#9146FF]/30 hover:text-white"
                  >
                    {tournament.estado === 'En Progreso' && (
                      <span className="h-2 w-2 animate-pulse rounded-full bg-red-400" />
                    )}
                    <Tv className="h-3.5 w-3.5 text-[#bf94ff]" />
                    <span>{t('card.watchTwitch')}</span>
                  </a>
                )}
                {isValidHttpUrl(tournament.discordLink) && (
                  <a
                    href={tournament.discordLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#5865F2]/40 bg-[#5865F2]/15 px-3 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-[#5865F2]/30 hover:text-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#8ea1e1]" />
                    <span>{t('card.joinDiscord')}</span>
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-white/5 pt-3">
            {tournament.estado === 'Abierto' && (
              <>
                {!user ? (
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-blue-600/20 py-2.5 text-sm font-semibold text-blue-300 transition hover:bg-blue-600/30"
                  >
                    <LogIn className="h-4 w-4" />
                    {t('card.loginToRegister')}
                  </button>
                ) : isRegistered ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmAction('unregister')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:opacity-50"
                  >
                    <UserMinus className="h-4 w-4" />
                    {t('card.unregister')}
                  </button>
                ) : isFull ? (
                  <button
                    type="button"
                    disabled
                    className="w-full cursor-not-allowed rounded-xl bg-slate-800 py-2.5 text-sm font-semibold text-slate-400"
                  >
                    {t('card.full')}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onRegisterClick(tournament)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:opacity-50"
                  >
                    <UserPlus className="h-4 w-4" />
                    {t('card.register')}
                  </button>
                )}
              </>
            )}

            {tournament.estado === 'Check In' && (
              <>
                {user && isRegistered ? (
                  isCheckedIn ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmAction('cancelCheckIn')}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      {t('card.cancelCheckIn')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleConfirmCheckIn}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {t('card.checkIn')}
                    </button>
                  )
                ) : (
                  <div className="rounded-xl border border-violet-500/20 bg-violet-500/10 py-2 text-center text-xs font-medium text-violet-300">
                    {t('card.checkInOnlyRegistered')}
                  </div>
                )}
              </>
            )}

            {(tournament.estado === 'En Progreso' || tournament.estado === 'Finalizado') && (
              <>
                {isValidHttpUrl(tournament.bracketsLink) ? (
                  <a
                    href={tournament.bracketsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {t('card.viewBrackets')}
                  </a>
                ) : (
                  <div className="rounded-xl border border-white/5 bg-white/5 py-2 text-center text-xs text-slate-400">
                    {t('card.bracketsSoon')}
                  </div>
                )}
              </>
            )}

            {tournament.estado === 'Próximamente' && (
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 py-2 text-center text-xs font-medium text-amber-300">
                {t('card.registrationsSoon')}
              </div>
            )}
          </div>
        </div>
      </article>

      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction === 'unregister'
            ? t('card.confirmUnregisterTitle')
            : t('card.confirmCancelCheckInTitle')
        }
        description={
          confirmAction === 'unregister'
            ? t('card.confirmUnregisterDesc', { name: tournament.nombre })
            : t('card.confirmCancelCheckInDesc', { name: tournament.nombre })
        }
        confirmLabel={
          confirmAction === 'unregister'
            ? t('card.confirmUnregisterBtn')
            : t('card.cancelCheckIn')
        }
        cancelLabel={t('common.cancel')}
        loading={busy}
        onConfirm={handleConfirmedDialogAction}
        onCancel={() => setConfirmAction(null)}
      />
    </>
  );
}
