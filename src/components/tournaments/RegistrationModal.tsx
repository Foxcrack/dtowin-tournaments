import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, ExternalLink, Gamepad2, Info, Loader2, MessageSquare, Trophy } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import { registerForTournament } from '@/services/tournamentService';
import { formatTetrioRank } from '@/services/tetrioService';
import { isValidHttpUrl } from '@/utils/format';
import type { Tournament } from '@/types/tournament';

interface RegistrationModalProps {
  tournament: Tournament | null;
  onClose: () => void;
}

export function RegistrationModal({ tournament, onClose }: RegistrationModalProps) {
  const { user, profile, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [gameUsername, setGameUsername] = useState('');
  const [discordUsername, setDiscordUsername] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tournament) return;
    setError(null);
    const linkedTetrio = profile?.gameAccounts?.tetrio?.username || '';
    const linkedDiscord = profile?.discord?.username || '';
    setGameUsername(tournament.juego === 'tetrio' ? linkedTetrio : '');
    setDiscordUsername(linkedDiscord);
  }, [tournament, profile]);

  if (!tournament) return null;

  const isTetrio = tournament.juego === 'tetrio';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setError(null);

    try {
      await registerForTournament({
        tournament,
        userId: user.uid,
        userEmail: user.email || '',
        userName: profile?.nombre || user.displayName || user.email?.split('@')[0] || 'Player',
        userPhoto: profile?.photoURL || user.photoURL,
        gameUsername,
        discordUsername,
        existingTetrioAccount: profile?.gameAccounts?.tetrio ?? null,
      });
      await refreshProfile();
      showToast(t('reg.success', { name: tournament.nombre }), 'success');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(tournament)}
      onClose={onClose}
      title={t('reg.title')}
      subtitle={tournament.nombre}
      size="md"
    >
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/10 p-3.5 text-sm text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
        <div>
          <p>
            {t('reg.registeringFor')} <strong>{tournament.nombre}</strong>.
          </p>
          {isTetrio && tournament.rankCap && (
            <p className="mt-1 text-xs text-amber-300">
              {t('reg.rankCapNotice')}: <strong>{formatTetrioRank(tournament.rankCap)}</strong>.
            </p>
          )}
          {isValidHttpUrl(tournament.discordLink) && (
            <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-indigo-200">
              <span>{t('reg.discordServerNote')}</span>
              <a
                href={tournament.discordLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-indigo-300 underline hover:text-white"
              >
                {t('card.joinDiscord')}
                <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="reg-game-username"
            className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-slate-200"
          >
            <Gamepad2 className="h-4 w-4 text-blue-400" />
            {isTetrio ? t('reg.tetrioUser') : t('reg.gameUser')}
          </label>
          <input
            id="reg-game-username"
            type="text"
            required
            maxLength={50}
            value={gameUsername}
            onChange={(e) => setGameUsername(e.target.value)}
            placeholder={isTetrio ? t('reg.tetrioPlaceholder') : t('reg.gamePlaceholder')}
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-400">
            {isTetrio ? t('reg.tetrioHelp') : t('reg.gameHelp')}
          </p>
        </div>

        <div>
          <label
            htmlFor="reg-discord-username"
            className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-slate-200"
          >
            <MessageSquare className="h-4 w-4 text-indigo-400" />
            Discord *
          </label>
          <input
            id="reg-discord-username"
            type="text"
            required
            maxLength={50}
            value={discordUsername}
            onChange={(e) => setDiscordUsername(e.target.value)}
            placeholder={t('reg.discordPlaceholder')}
            className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-400">{t('reg.discordHelp')}</p>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            {t('reg.importantTitle')}
          </p>
          <ul className="list-disc space-y-1 pl-4 text-amber-200/90">
            <li>{t('reg.tip1')}</li>
            <li>{t('reg.tip2')}</li>
            <li>{t('reg.tip3')}</li>
          </ul>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-white/10 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="brand-gradient inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trophy className="h-4 w-4" />
            )}
            {submitting ? t('reg.verifying') : t('reg.confirmBtn')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
