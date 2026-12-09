import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardCheck,
  Clock,
  DoorOpen,
  ListOrdered,
  Radio,
  Rocket,
  ShieldCheck,
  Trophy,
  User,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { getPlatformStats, subscribeToTournaments } from '@/services/tournamentService';
import { getBannerImageMap } from '@/services/bannerService';
import { getLeaderboard } from '@/services/leaderboardService';
import type { Tournament, TournamentRegistration, TournamentStatus } from '@/types/tournament';
import type { LeaderboardEntry } from '@/types/user';
import type { TranslationKey } from '@/i18n/translations';
import { TournamentCard } from '@/components/tournaments/TournamentCard';
import { RegistrationModal } from '@/components/tournaments/RegistrationModal';
import { ParticipantsModal } from '@/components/tournaments/ParticipantsModal';
import { LeaderboardList } from '@/components/leaderboard/LeaderboardList';
import { Spinner } from '@/components/common/Spinner';
import { DEFAULT_MASCOT_URL } from '@/utils/format';

interface CategoryConfig {
  status: TournamentStatus;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  icon: typeof Radio;
  accentClass: string;
  showLivePill?: boolean;
}

const CATEGORIES: CategoryConfig[] = [
  {
    status: 'En Progreso',
    titleKey: 'home.catLiveTitle',
    descKey: 'home.catLiveDesc',
    icon: Radio,
    accentClass: 'bg-red-500/15 text-red-400 border-red-500/30',
    showLivePill: true,
  },
  {
    status: 'Abierto',
    titleKey: 'home.catOpenTitle',
    descKey: 'home.catOpenDesc',
    icon: DoorOpen,
    accentClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  },
  {
    status: 'Check In',
    titleKey: 'home.catCheckinTitle',
    descKey: 'home.catCheckinDesc',
    icon: ClipboardCheck,
    accentClass: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
  },
  {
    status: 'Próximamente',
    titleKey: 'home.catSoonTitle',
    descKey: 'home.catSoonDesc',
    icon: Clock,
    accentClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  },
];

export function HomePage() {
  const { user, profile, isAdmin, openAuthModal } = useAuth();
  const { t } = useLanguage();

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [bannerMap, setBannerMap] = useState<Record<string, string>>({});
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);
  const [stats, setStats] = useState({ activeTournaments: 0, totalPlayers: 0, loaded: false });

  const [registerTarget, setRegisterTarget] = useState<Tournament | null>(null);
  const [participantsModalData, setParticipantsModalData] = useState<{
    tournament: Tournament;
    participants: TournamentRegistration[];
  } | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToTournaments(
      (items) => {
        setTournaments(items.filter((item) => item.visible !== false));
        setLoadingTournaments(false);
      },
      () => setLoadingTournaments(false),
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    getBannerImageMap()
      .then(setBannerMap)
      .catch((err) => console.warn('Could not preload banners:', err));

    getLeaderboard(10)
      .then(setLeaderboard)
      .catch((err) => console.error('Error loading leaderboard:', err))
      .finally(() => setLoadingLeaderboard(false));

    getPlatformStats()
      .then((res) => setStats({ ...res, loaded: true }))
      .catch(() => setStats({ activeTournaments: 50, totalPlayers: 1000, loaded: true }));
  }, []);

  const groupedTournaments = useMemo(() => {
    const map: Record<TournamentStatus, Tournament[]> = {
      'En Progreso': [],
      Abierto: [],
      'Check In': [],
      Próximamente: [],
      Finalizado: [],
    };
    for (const item of tournaments) {
      if (map[item.estado]) {
        map[item.estado].push(item);
      }
    }
    return map;
  }, [tournaments]);

  const resolveBannerForTournament = (tournament: Tournament): string | null => {
    if (tournament.bannerId) {
      if (
        tournament.bannerId.startsWith('http://') ||
        tournament.bannerId.startsWith('https://') ||
        tournament.bannerId.startsWith('data:image')
      ) {
        return tournament.bannerId;
      }
      if (bannerMap[tournament.bannerId]) {
        return bannerMap[tournament.bannerId];
      }
    }
    return tournament.banner || null;
  };

  return (
    <div>
      {/* HERO */}
      <section className="hero-gradient relative overflow-hidden border-b border-white/10 py-20 sm:py-28">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="animate-orb absolute -top-24 -left-24 h-80 w-80 rounded-full bg-blue-600/25 blur-3xl" />
          <div className="animate-orb-delayed absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-rose-600/20 blur-3xl" />
          <div className="animate-orb absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />
        </div>

        <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="mb-6 flex justify-center">
            <img
              src={DEFAULT_MASCOT_URL}
              alt="Dtowin Mascot"
              className="animate-mascot h-28 w-28 object-contain drop-shadow-[0_12px_30px_rgba(37,99,235,0.45)] sm:h-36 sm:w-36"
            />
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-blue-200 backdrop-blur-md">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            {t('home.badge')}
          </div>

          <h1 className="mt-5 bg-gradient-to-br from-white via-white to-blue-200 bg-clip-text text-4xl font-black tracking-tight text-transparent sm:text-5xl lg:text-6xl">
            {user
              ? t('home.welcomeUser', { name: profile?.nombre || user.displayName || 'Player' })
              : t('home.welcomeGuest')}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
            {t('home.subtitle')}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {isAdmin ? (
              <Link
                to="/admin"
                className="brand-gradient inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/25 transition hover:scale-[1.02]"
              >
                <ShieldCheck className="h-4 w-4" />
                {t('home.ctaAdmin')}
              </Link>
            ) : user ? (
              <Link
                to="/perfil"
                className="brand-gradient inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/25 transition hover:scale-[1.02]"
              >
                <User className="h-4 w-4" />
                {t('home.ctaProfile')}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('register')}
                className="brand-gradient inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/25 transition hover:scale-[1.02]"
              >
                <Rocket className="h-4 w-4" />
                {t('home.ctaRegister')}
              </button>
            )}

            <a
              href="#torneos"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:border-white/30 hover:bg-white/10"
            >
              <Trophy className="h-4 w-4 text-amber-400" />
              {t('home.ctaTournaments')}
            </a>
          </div>

          <div className="mx-auto mt-12 grid max-w-xl grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-[#080b14]/60 p-4 backdrop-blur-md">
            <div>
              <p className="brand-gradient-text text-2xl font-black sm:text-3xl">
                {stats.loaded ? `${stats.activeTournaments}+` : '--'}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-400">
                {t('home.statTournaments')}
              </p>
            </div>
            <div>
              <p className="brand-gradient-text text-2xl font-black sm:text-3xl">
                {stats.loaded ? `${stats.totalPlayers}+` : '--'}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-400">{t('home.statPlayers')}</p>
            </div>
            <div>
              <p className="brand-gradient-text text-2xl font-black sm:text-3xl">24/7</p>
              <p className="mt-0.5 text-xs font-medium text-slate-400">
                {t('home.statAvailable')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* TOURNAMENTS */}
      <section id="torneos" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            {t('home.sectionTournaments')}{' '}
            <span className="brand-gradient-text">{t('home.sectionEvents')}</span>
          </h2>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            {t('home.sectionTournamentsSub')}
          </p>
        </div>

        {loadingTournaments ? (
          <Spinner size="lg" label={t('home.loadingTournaments')} />
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {CATEGORIES.map((category) => {
              const Icon = category.icon;
              const list = groupedTournaments[category.status];

              return (
                <div
                  key={category.status}
                  className="glass-card flex flex-col rounded-3xl p-5 shadow-xl sm:p-6"
                >
                  <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${category.accentClass}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-white">{t(category.titleKey)}</h3>
                        <p className="text-xs text-slate-400">{t(category.descKey)}</p>
                      </div>
                    </div>

                    {category.showLivePill && list.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-[11px] font-bold tracking-wider text-red-300">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-red-400" />
                        {t('home.catLivePill')}
                      </span>
                    )}
                  </div>

                  {list.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-10 text-center">
                      <Trophy className="mb-2 h-8 w-8 text-slate-600" />
                      <p className="text-sm font-medium text-slate-400">
                        {t('home.emptyCategory')}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {list.map((tournament) => (
                        <TournamentCard
                          key={tournament.id}
                          tournament={tournament}
                          bannerUrl={resolveBannerForTournament(tournament)}
                          onRegisterClick={(item) => setRegisterTarget(item)}
                          onViewParticipants={(item, participants) =>
                            setParticipantsModalData({ tournament: item, participants })
                          }
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* LEADERBOARD PREVIEW */}
      <section className="border-t border-white/5 bg-gradient-to-b from-blue-950/15 to-transparent py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              {t('home.leaderboardTitle')}{' '}
              <span className="brand-gradient-text">{t('home.leaderboardHighlight')}</span>
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">{t('home.leaderboardSub')}</p>
          </div>

          {loadingLeaderboard ? (
            <Spinner label={t('home.loadingLeaderboard')} />
          ) : (
            <LeaderboardList entries={leaderboard} />
          )}

          <div className="mt-8 text-center">
            <Link
              to="/leaderboard"
              className="brand-gradient inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:opacity-95"
            >
              <ListOrdered className="h-4 w-4" />
              {t('home.viewFullRanking')}
            </Link>
          </div>
        </div>
      </section>

      <RegistrationModal tournament={registerTarget} onClose={() => setRegisterTarget(null)} />

      <ParticipantsModal
        tournament={participantsModalData?.tournament ?? null}
        participants={participantsModalData?.participants ?? []}
        onClose={() => setParticipantsModalData(null)}
      />
    </div>
  );
}
