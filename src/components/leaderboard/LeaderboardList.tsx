import { Link } from 'react-router-dom';
import { Award, Trophy } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { LeaderboardEntry } from '@/types/user';
import { DEFAULT_LOGO_URL } from '@/utils/format';

interface LeaderboardListProps {
  entries: LeaderboardEntry[];
  emptyMessage?: string;
}

function getRankMedal(rank: number): { emoji: string; colorClass: string } {
  if (rank === 1) return { emoji: '🥇', colorClass: 'text-amber-400' };
  if (rank === 2) return { emoji: '🥈', colorClass: 'text-slate-200' };
  if (rank === 3) return { emoji: '🥉', colorClass: 'text-orange-400' };
  return { emoji: '', colorClass: 'text-slate-400' };
}

export function LeaderboardList({ entries, emptyMessage }: LeaderboardListProps) {
  const { t, dateLocale } = useLanguage();

  if (entries.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-10 text-center text-sm text-slate-400">
        {emptyMessage || t('lb.emptyDefault')}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map((entry) => {
        const medal = getRankMedal(entry.rank);

        return (
          <Link
            key={entry.docId}
            to={`/perfil?uid=${encodeURIComponent(entry.uid)}`}
            className="group relative flex items-center justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0f1422]/90 px-4 py-3.5 transition hover:border-blue-500/40 hover:bg-[#131a2e] sm:px-6"
          >
            {entry.bannerImageUrl && (
              <div
                aria-hidden="true"
                className="leaderboard-banner-clip pointer-events-none absolute inset-y-0 left-0 w-48 opacity-25 transition-opacity duration-300 group-hover:opacity-45 sm:w-64"
                style={{
                  backgroundImage: `url(${entry.bannerImageUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              />
            )}

            <div className="relative z-10 flex min-w-0 items-center gap-3 sm:gap-4">
              <div
                className={`flex w-10 shrink-0 items-center justify-center text-base font-extrabold ${medal.colorClass}`}
              >
                {medal.emoji ? (
                  <span className="text-xl">{medal.emoji}</span>
                ) : (
                  <span>#{entry.rank}</span>
                )}
              </div>

              <img
                src={entry.photoURL || DEFAULT_LOGO_URL}
                alt={entry.nombre}
                className="h-11 w-11 shrink-0 rounded-full border-2 border-white/15 object-cover shadow"
              />

              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white transition group-hover:text-blue-300 sm:text-base">
                  {entry.nombre}
                </p>
                <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-amber-400" />
                    {entry.badgesCount}{' '}
                    {entry.badgesCount === 1 ? t('lb.badgeSingular') : t('lb.badgePlural')}
                  </span>
                  {entry.victorias > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Trophy className="h-3.5 w-3.5 text-emerald-400" />
                      {entry.victorias}{' '}
                      {entry.victorias === 1 ? t('lb.winSingular') : t('lb.winPlural')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="relative z-10 shrink-0 text-right">
              <span className="brand-gradient-text text-lg font-black sm:text-xl">
                {entry.puntos.toLocaleString(dateLocale)}
              </span>
              <span className="ml-1 text-xs font-semibold text-slate-400">{t('common.pts')}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
