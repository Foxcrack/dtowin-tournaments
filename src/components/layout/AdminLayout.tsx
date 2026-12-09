import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import { Spinner } from '@/components/common/Spinner';
import { DEFAULT_LOGO_URL, resolveUserPhoto } from '@/utils/format';
import type { TranslationKey } from '@/i18n/translations';

const NAV_ITEMS: { to: string; labelKey: TranslationKey; icon: typeof LayoutDashboard; end?: boolean }[] = [
  { to: '/admin', labelKey: 'admin.dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/torneos', labelKey: 'admin.tournaments', icon: Trophy },
  { to: '/admin/participantes', labelKey: 'admin.participants', icon: Users },
  { to: '/admin/badges', labelKey: 'admin.badges', icon: Award },
  { to: '/admin/banners', labelKey: 'admin.banners', icon: ImageIcon },
  { to: '/admin/resultados', labelKey: 'admin.results', icon: BarChart3 },
  { to: '/admin/configuracion', labelKey: 'admin.config', icon: Settings },
];

export function AdminLayout() {
  const { user, profile, loading, isAdmin, openAuthModal, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19]">
        <Spinner size="lg" label={t('admin.verifying')} />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0F19] p-6 text-center">
        <div className="glass-card max-w-md rounded-2xl p-8 shadow-2xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-white">{t('admin.restrictedTitle')}</h1>
          <p className="mt-2 text-sm text-slate-400">
            {user ? t('admin.restrictedNoPerm') : t('admin.restrictedNoAuth')}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {!user && (
              <button
                type="button"
                onClick={() => {
                  navigate('/');
                  openAuthModal('login');
                }}
                className="brand-gradient rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              >
                {t('common.login')}
              </button>
            )}
            <Link
              to="/"
              className="rounded-xl border border-white/10 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              {t('admin.backToSite')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const avatarSrc = resolveUserPhoto({
    photoURL: profile?.photoURL || user.photoURL,
    photoData: profile?.photoData,
  });

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-sm'
        : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
    }`;

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0F19]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={t('nav.openMenu')}
              className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/5 lg:hidden"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to="/admin" className="flex items-center gap-3">
              <img
                src={DEFAULT_LOGO_URL}
                alt="Dtowin"
                className="h-9 w-9 rounded-full border border-white/15 object-cover"
              />
              <div>
                <span className="block text-base font-bold text-white">{t('admin.title')}</span>
                <span className="hidden text-xs text-slate-400 sm:block">Dtowin Torneos</span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
            <LanguageToggle />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t('common.viewSite')}
            </Link>
            <div className="flex items-center gap-2.5 rounded-full border border-white/10 bg-slate-900/80 py-1 pr-3 pl-1.5">
              <img
                src={avatarSrc}
                alt={profile?.nombre || 'Admin'}
                className="h-7 w-7 rounded-full border border-white/15 object-cover"
              />
              <span className="hidden max-w-[120px] truncate text-xs font-semibold text-white sm:inline">
                {profile?.nombre || 'Admin'}
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              title={t('common.logout')}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-red-500/15 hover:text-red-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <aside className={`${sidebarOpen ? 'block' : 'hidden'} lg:col-span-3 lg:block xl:col-span-2`}>
          <div className="sticky top-24 rounded-2xl border border-white/10 bg-[#111827]/85 p-3 shadow-xl backdrop-blur-md">
            <p className="mb-3 px-3 pt-1 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              {t('admin.mainMenu')}
            </p>
            <nav className="space-y-1">
              {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setSidebarOpen(false)}
                  className={linkClass}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{t(labelKey)}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>

        <main className="min-w-0 lg:col-span-9 xl:col-span-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
