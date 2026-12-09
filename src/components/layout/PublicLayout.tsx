import { Link, Outlet } from 'react-router-dom';
import { Globe } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { AuthModal } from '@/components/common/AuthModal';
import { useLanguage } from '@/contexts/LanguageContext';
import { DEFAULT_LOGO_URL } from '@/utils/format';

export function PublicLayout() {
  const { t } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col bg-[#080b14] text-[#f0f4ff]">
      <Navbar />
      <main className="flex-1 pt-16">
        <Outlet />
      </main>
      <footer className="border-t border-white/10 bg-[#060810] py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <img
                src={DEFAULT_LOGO_URL}
                alt="Dtowin"
                className="h-10 w-10 rounded-full border border-white/15 object-cover"
              />
              <h3 className="text-lg font-bold text-white">Dtowin {t('nav.tournaments')}</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">{t('footer.desc')}</p>
            <div className="mt-4 flex items-center gap-3">
              <a
                href="https://vulpium-f8c62.web.app"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Website"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:border-blue-500/40 hover:bg-blue-500/15 hover:text-white"
              >
                <Globe className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold tracking-wider text-slate-200 uppercase">
              {t('footer.navigation')}
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/" className="transition hover:text-white">
                  {t('nav.tournaments')}
                </Link>
              </li>
              <li>
                <Link to="/leaderboard" className="transition hover:text-white">
                  {t('footer.globalLeaderboard')}
                </Link>
              </li>
              <li>
                <Link to="/perfil" className="transition hover:text-white">
                  {t('nav.profile')}
                </Link>
              </li>
              <li>
                <Link to="/verificar-uid" className="transition hover:text-white">
                  {t('footer.verifyUid')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold tracking-wider text-slate-200 uppercase">
              {t('footer.support')}
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li>
                <a
                  href="https://twfoxcrack.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-white"
                >
                  {t('footer.contact')}
                </a>
              </li>
              <li>
                <Link to="/terminos" className="transition hover:text-white">
                  {t('footer.terms')}
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-7xl border-t border-white/5 px-4 pt-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} Dtowin Torneos. {t('footer.rights')}
        </div>
      </footer>
      <AuthModal />
    </div>
  );
}
