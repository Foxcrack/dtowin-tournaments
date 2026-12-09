import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Crown,
  LogOut,
  Menu,
  ShieldCheck,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import { DEFAULT_LOGO_URL, resolveDisplayName, resolveUserPhoto } from '@/utils/format';

export function Navbar() {
  const { user, profile, isAdmin, openAuthModal, logout } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMobileOpen(false);
    await logout();
    showToast(t('nav.loggedOut'), 'info');
    navigate('/');
  };

  const displayName = profile
    ? profile.nombre
    : resolveDisplayName({
        displayName: user?.displayName,
        email: user?.email,
      });

  const avatarSrc = resolveUserPhoto({
    photoURL: profile?.photoURL || user?.photoURL,
    photoData: profile?.photoData,
  });

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3.5 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-blue-500/15 text-blue-400'
        : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }`;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-all duration-200 ${
        scrolled
          ? 'border-white/10 bg-[#080b14]/90 shadow-lg backdrop-blur-xl'
          : 'border-white/5 bg-[#080b14]/65 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3">
          <img
            src={DEFAULT_LOGO_URL}
            alt="Dtowin"
            className="h-9 w-9 rounded-full border border-white/15 object-cover shadow"
          />
          <span className="text-lg font-extrabold tracking-tight text-white">
            Dtowin <span className="brand-gradient-text">{t('nav.tournaments')}</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            {t('nav.tournaments')}
          </NavLink>
          <NavLink to="/leaderboard" className={navLinkClass}>
            {t('nav.leaderboard')}
          </NavLink>
          {user && (
            <NavLink to="/perfil" className={navLinkClass}>
              {t('nav.profile')}
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <ShieldCheck className="h-4 w-4" />
                {t('nav.admin')}
              </span>
            </NavLink>
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <LanguageToggle />

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/5 py-1.5 pr-3 pl-1.5 text-sm font-medium text-white transition hover:border-white/20 hover:bg-white/10"
              >
                <img
                  src={avatarSrc}
                  alt={displayName}
                  className="h-7 w-7 rounded-full border border-white/20 object-cover"
                />
                <span className="hidden max-w-[130px] truncate sm:inline">{displayName}</span>
                {isAdmin && <Crown className="h-3.5 w-3.5 text-amber-400" />}
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-2xl animate-modal">
                  <div className="border-b border-white/10 px-4 py-3">
                    <p className="truncate text-sm font-semibold text-white">{displayName}</p>
                    <p className="truncate text-xs text-slate-400">{user.email}</p>
                  </div>
                  <div className="p-1.5">
                    <Link
                      to="/perfil"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 transition hover:bg-white/10"
                    >
                      <User className="h-4 w-4 text-blue-400" />
                      {t('nav.profile')}
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 transition hover:bg-white/10"
                    >
                      <Trophy className="h-4 w-4 text-emerald-400" />
                      {t('nav.tournaments')}
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-amber-300 transition hover:bg-amber-500/15"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        {t('nav.adminPanel')}
                      </Link>
                    )}
                    <div className="my-1 border-t border-white/10" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-300 transition hover:bg-red-500/15"
                    >
                      <LogOut className="h-4 w-4" />
                      {t('common.logout')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="brand-gradient rounded-full px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:opacity-95 sm:px-5 sm:text-sm"
            >
              {t('common.login')}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={t('nav.openMenu')}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0b101d]/95 px-4 py-3 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-1">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t('nav.tournaments')}
            </NavLink>
            <NavLink to="/leaderboard" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t('nav.leaderboard')}
            </NavLink>
            <NavLink to="/perfil" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              {t('nav.profile')}
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                {t('nav.adminPanel')}
              </NavLink>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
