import { useState, type FormEvent } from 'react';
import { Loader2, Mail, Lock, User as UserIcon } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import { DEFAULT_LOGO_URL } from '@/utils/format';

export function AuthModal() {
  const {
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
  } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = authModalMode === 'register';

  const handleGoogle = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await loginWithGoogle();
      showToast(t('auth.loginSuccess'), 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (isRegister) {
        if (!username.trim()) {
          setError(t('auth.enterUsername'));
          setSubmitting(false);
          return;
        }
        await registerWithEmail(email, password, username);
        showToast(t('auth.registerSuccess'), 'success');
      } else {
        await loginWithEmail(email, password);
        showToast(t('auth.loginSuccess'), 'success');
      }
      setEmail('');
      setPassword('');
      setUsername('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={authModalOpen} onClose={closeAuthModal} size="sm">
      <div className="text-center">
        <img
          src={DEFAULT_LOGO_URL}
          alt="Dtowin Logo"
          className="mx-auto mb-3 h-16 w-16 rounded-full border-2 border-white/15 object-cover shadow-lg"
        />
        <h2 className="text-2xl font-bold text-white">
          {isRegister ? t('auth.registerTitle') : t('auth.loginTitle')}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {isRegister ? t('auth.registerSubtitle') : t('auth.loginSubtitle')}
        </p>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-center text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="mt-6 space-y-3">
        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-lg transition hover:bg-slate-100 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
          ) : (
            <img
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
              alt="Google"
              className="h-5 w-5"
            />
          )}
          {isRegister ? t('auth.registerGoogle') : t('auth.continueGoogle')}
        </button>

        <button
          type="button"
          onClick={() => {
            setShowEmailForm((v) => !v);
            setError(null);
          }}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10"
        >
          {showEmailForm ? t('auth.hideEmail') : t('auth.useEmail')}
        </button>

        {showEmailForm && (
          <form onSubmit={handleEmailSubmit} className="space-y-3 pt-2">
            {isRegister && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  {t('auth.username')}
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={t('auth.usernamePlaceholder')}
                    className="w-full rounded-xl border border-white/10 bg-slate-900/90 py-2.5 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                {t('auth.email')}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/90 py-2.5 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/10 bg-slate-900/90 py-2.5 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="brand-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60"
            >
              {submitting
                ? t('common.processing')
                : isRegister
                  ? t('auth.registerTitle')
                  : t('auth.loginTitle')}
            </button>
          </form>
        )}

        <p className="pt-2 text-center text-sm text-slate-400">
          {isRegister ? t('auth.hasAccount') : t('auth.noAccount')}{' '}
          <button
            type="button"
            onClick={() => {
              setError(null);
              openAuthModal(isRegister ? 'login' : 'register');
            }}
            className="font-semibold text-blue-400 transition hover:text-blue-300"
          >
            {isRegister ? t('auth.signInLink') : t('auth.signUpLink')}
          </button>
        </p>
      </div>
    </Modal>
  );
}
