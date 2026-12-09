import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, Trophy } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { getLeaderboard } from '@/services/leaderboardService';
import type { LeaderboardEntry } from '@/types/user';
import { LeaderboardList } from '@/components/leaderboard/LeaderboardList';
import { Spinner } from '@/components/common/Spinner';

export function LeaderboardPage() {
  const { t } = useLanguage();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    getLeaderboard()
      .then(setEntries)
      .catch((error) => console.error('Error loading full leaderboard:', error))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((item) => item.nombre.toLowerCase().includes(q));
  }, [entries, search]);

  return (
    <section className="mx-auto min-h-[calc(100vh-4rem)] max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1 text-xs font-semibold text-amber-300">
          <Trophy className="h-3.5 w-3.5" />
          {t('lb.officialPill')}
        </div>
        <h1 className="text-3xl font-black text-white sm:text-4xl">
          {t('lb.title')} <span className="brand-gradient-text">{t('lb.titleHighlight')}</span>
        </h1>
        <p className="mt-2 text-sm text-slate-400">{t('lb.subtitle')}</p>
      </div>

      <div className="mb-6 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('lb.searchPlaceholder')}
            className="w-full rounded-xl border border-white/10 bg-[#0f1422] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <span className="text-right text-xs font-medium text-slate-400">
          {t('lb.showingCount', { shown: filtered.length, total: entries.length })}
        </span>
      </div>

      {loading ? (
        <Spinner size="lg" label={t('lb.loading')} />
      ) : (
        <LeaderboardList
          entries={filtered}
          emptyMessage={search ? t('lb.emptySearch') : t('lb.emptyDefault')}
        />
      )}

      <div className="mt-10 text-center">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('lb.backToTournaments')}
        </Link>
      </div>
    </section>
  );
}
