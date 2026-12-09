import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Check, Copy, Fingerprint } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Spinner } from '@/components/common/Spinner';

export function VerifyUidPage() {
  const { user, loading, openAuthModal } = useAuth();
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!user) return;
    await navigator.clipboard.writeText(user.uid);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" label={t('uid.loading')} />
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-lg px-4 py-16">
      <div className="glass-card rounded-3xl p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400">
            <Fingerprint className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-black text-white">{t('uid.title')}</h1>
          <p className="mt-1 text-sm text-slate-400">{t('uid.subtitle')}</p>
        </div>

        {user ? (
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                {t('uid.yourUid')}
              </p>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950 p-3.5">
                <code className="break-all font-mono text-sm text-blue-300">{user.uid}</code>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? t('uid.copied') : t('uid.copy')}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-xs text-amber-200">
              <p className="font-semibold text-amber-300">{t('uid.adminNoteTitle')}</p>
              <p className="mt-1 leading-relaxed">{t('uid.adminNoteBody')}</p>
            </div>

            <Link
              to="/"
              className="block w-full rounded-xl bg-slate-800 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              {t('uid.backHome')}
            </Link>
          </div>
        ) : (
          <div className="space-y-4 text-center">
            <AlertTriangle className="mx-auto h-12 w-12 text-amber-400" />
            <p className="text-sm text-slate-300">{t('uid.loginRequired')}</p>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="brand-gradient rounded-full px-6 py-2.5 text-sm font-semibold text-white"
            >
              {t('common.login')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
