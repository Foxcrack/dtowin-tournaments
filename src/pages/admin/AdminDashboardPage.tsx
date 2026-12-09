import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BarChart3, Image as ImageIcon, Trophy, Users } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { getAllUsers } from '@/services/userService';
import {
  getAllTournaments,
  getTournamentRegistrationsCount,
} from '@/services/tournamentService';
import type { Tournament } from '@/types/tournament';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Spinner } from '@/components/common/Spinner';
import { countUserBadges } from '@/utils/format';
import { formatDateTimeLocal, getTournamentDate } from '@/utils/date';

interface DashboardRow {
  tournament: Tournament;
  inscritos: number;
}

export function AdminDashboardPage() {
  const { t, dateLocale } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [totalUsers, setTotalUsers] = useState(0);
  const [activeTournaments, setActiveTournaments] = useState(0);
  const [totalBadgesAwarded, setTotalBadgesAwarded] = useState(0);
  const [upcomingRows, setUpcomingRows] = useState<DashboardRow[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [users, tournaments] = await Promise.all([getAllUsers(), getAllTournaments()]);

        setTotalUsers(users.length);
        setTotalBadgesAwarded(users.reduce((acc, u) => acc + countUserBadges(u.badges), 0));

        const active = tournaments.filter((t) =>
          ['Abierto', 'Check In', 'En Progreso'].includes(t.estado),
        );
        setActiveTournaments(active.length);

        const upcoming = tournaments
          .filter((t) => t.estado !== 'Finalizado')
          .sort((a, b) => {
            const tA = getTournamentDate(a)?.getTime() ?? Number.MAX_SAFE_INTEGER;
            const tB = getTournamentDate(b)?.getTime() ?? Number.MAX_SAFE_INTEGER;
            return tA - tB;
          })
          .slice(0, 8);

        const counts = await Promise.all(
          upcoming.map(async (tournament) => ({
            tournament,
            inscritos: await getTournamentRegistrationsCount(tournament.id),
          })),
        );
        setUpcomingRows(counts);
      } catch (error) {
        console.error('Error cargando dashboard admin:', error);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  if (loading) {
    return <Spinner size="lg" label={t('admin.dash.loading')} />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-white">{t('admin.dash.title')}</h1>
        <p className="mt-1 text-sm text-slate-400">{t('admin.dash.subtitle')}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="glass-card rounded-2xl border-t-4 border-t-blue-500 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                {t('admin.dash.totalUsers')}
              </p>
              <p className="mt-2 text-3xl font-black text-white">
                {totalUsers.toLocaleString(dateLocale)}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400">
              <Users className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl border-t-4 border-t-emerald-500 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                {t('admin.dash.activeTournaments')}
              </p>
              <p className="mt-2 text-3xl font-black text-white">{activeTournaments}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <Trophy className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl border-t-4 border-t-amber-500 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                {t('admin.dash.badgesAwarded')}
              </p>
              <p className="mt-2 text-3xl font-black text-white">
                {totalBadgesAwarded.toLocaleString(dateLocale)}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <Award className="h-6 w-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-4 text-lg font-bold text-white">{t('admin.dash.quickAccess')}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              to: '/admin/torneos',
              title: 'Gestionar Torneos',
              desc: 'Crear, editar estados y configurar Challonge.',
              icon: Trophy,
              accent: 'bg-blue-500/15 text-blue-400 group-hover:bg-blue-500 group-hover:text-white',
            },
            {
              to: '/admin/participantes',
              title: 'Participantes',
              desc: 'Roles Host, puntos y asignación de badges.',
              icon: Users,
              accent:
                'bg-emerald-500/15 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white',
            },
            {
              to: '/admin/banners',
              title: 'Banners',
              desc: 'Subir y ordenar banners de torneos y perfiles.',
              icon: ImageIcon,
              accent:
                'bg-orange-500/15 text-orange-400 group-hover:bg-orange-500 group-hover:text-white',
            },
            {
              to: '/admin/resultados',
              title: 'Resultados',
              desc: 'Emparejamientos, posiciones y sincronización.',
              icon: BarChart3,
              accent:
                'bg-violet-500/15 text-violet-400 group-hover:bg-violet-500 group-hover:text-white',
            },
          ].map(({ to, title, desc, icon: Icon, accent }) => (
            <Link
              key={to}
              to={to}
              className="glass-card group flex items-center gap-4 rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-white/20"
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition ${accent}`}
              >
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white">{title}</h3>
                <p className="mt-0.5 text-xs text-slate-400">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Upcoming Tournaments */}
      <div className="glass-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="text-lg font-bold text-white">Torneos Activos y Próximos</h2>
          <Link
            to="/admin/torneos"
            className="text-xs font-semibold text-blue-400 hover:text-blue-300"
          >
            Ver todos →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-slate-900/50 text-xs tracking-wider text-slate-400 uppercase">
                <th className="px-6 py-3.5 font-semibold">Torneo</th>
                <th className="px-6 py-3.5 font-semibold">Fecha</th>
                <th className="px-6 py-3.5 font-semibold">Inscritos</th>
                <th className="px-6 py-3.5 font-semibold">Estado</th>
                <th className="px-6 py-3.5 text-right font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {upcomingRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-400">
                    No hay torneos activos o próximos programados.
                  </td>
                </tr>
              ) : (
                upcomingRows.map(({ tournament, inscritos }) => (
                  <tr key={tournament.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-6 py-4 font-semibold text-white">{tournament.nombre}</td>
                    <td className="px-6 py-4 text-slate-300">
                      {formatDateTimeLocal(getTournamentDate(tournament))}
                    </td>
                    <td className="px-6 py-4 text-slate-300">
                      {inscritos} / {tournament.capacidad ?? '∞'}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={tournament.estado} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/admin/torneos?edit=${tournament.id}`}
                        className="rounded-lg border border-blue-500/30 bg-blue-500/15 px-3 py-1.5 text-xs font-semibold text-blue-300 transition hover:bg-blue-500/25"
                      >
                        Gestionar
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
