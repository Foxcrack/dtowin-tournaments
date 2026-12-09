import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Spinner } from '@/components/common/Spinner';
import { HomePage } from '@/pages/public/HomePage';
import { LeaderboardPage } from '@/pages/public/LeaderboardPage';
import { ProfilePage } from '@/pages/public/ProfilePage';
import { DiscordCallbackPage } from '@/pages/public/DiscordCallbackPage';
import { TermsPage } from '@/pages/public/TermsPage';
import { VerifyUidPage } from '@/pages/public/VerifyUidPage';

const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminTournamentsPage = lazy(() =>
  import('@/pages/admin/AdminTournamentsPage').then((m) => ({ default: m.AdminTournamentsPage })),
);
const AdminParticipantsPage = lazy(() =>
  import('@/pages/admin/AdminParticipantsPage').then((m) => ({ default: m.AdminParticipantsPage })),
);
const AdminBadgesPage = lazy(() =>
  import('@/pages/admin/AdminBadgesPage').then((m) => ({ default: m.AdminBadgesPage })),
);
const AdminBannersPage = lazy(() =>
  import('@/pages/admin/AdminBannersPage').then((m) => ({ default: m.AdminBannersPage })),
);
const AdminResultsPage = lazy(() =>
  import('@/pages/admin/AdminResultsPage').then((m) => ({ default: m.AdminResultsPage })),
);
const AdminConfigPage = lazy(() =>
  import('@/pages/admin/AdminConfigPage').then((m) => ({ default: m.AdminConfigPage })),
);

function AdminSuspense({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<Spinner size="lg" label="Cargando módulo..." />}>{children}</Suspense>;
}

export function App() {
  const basename = import.meta.env.BASE_URL === '/' ? undefined : import.meta.env.BASE_URL;

  return (
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter basename={basename}>
          <Routes>
            {/* Public Layout Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/perfil" element={<ProfilePage />} />
              <Route path="/perfil/:uid" element={<ProfilePage />} />
              <Route path="/terminos" element={<TermsPage />} />
              <Route path="/verificar-uid" element={<VerifyUidPage />} />

              {/* Legacy .html route redirects for seamless compatibility */}
              <Route path="/index.html" element={<Navigate to="/" replace />} />
              <Route path="/index-torneos.html" element={<Navigate to="/" replace />} />
              <Route path="/leaderboard-completo.html" element={<Navigate to="/leaderboard" replace />} />
              <Route path="/perfil.html" element={<Navigate to="/perfil" replace />} />
              <Route path="/terminos_condiciones.html" element={<Navigate to="/terminos" replace />} />
              <Route path="/verificar-uid.html" element={<Navigate to="/verificar-uid" replace />} />
            </Route>

            {/* Discord OAuth Callback (both clean path and legacy .html path) */}
            <Route path="/discord-callback" element={<DiscordCallbackPage />} />
            <Route path="/discord-callback.html" element={<DiscordCallbackPage />} />

            {/* Admin Protected Routes (lazy-loaded) */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route
                index
                element={
                  <AdminSuspense>
                    <AdminDashboardPage />
                  </AdminSuspense>
                }
              />
              <Route
                path="torneos"
                element={
                  <AdminSuspense>
                    <AdminTournamentsPage />
                  </AdminSuspense>
                }
              />
              <Route
                path="participantes"
                element={
                  <AdminSuspense>
                    <AdminParticipantsPage />
                  </AdminSuspense>
                }
              />
              <Route
                path="badges"
                element={
                  <AdminSuspense>
                    <AdminBadgesPage />
                  </AdminSuspense>
                }
              />
              <Route
                path="banners"
                element={
                  <AdminSuspense>
                    <AdminBannersPage />
                  </AdminSuspense>
                }
              />
              <Route
                path="resultados"
                element={
                  <AdminSuspense>
                    <AdminResultsPage />
                  </AdminSuspense>
                }
              />
              <Route
                path="configuracion"
                element={
                  <AdminSuspense>
                    <AdminConfigPage />
                  </AdminSuspense>
                }
              />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  );
}

export default App;
