import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  clearPendingDiscordUid,
  exchangeDiscordCode,
  getPendingDiscordUid,
  validateDiscordOAuthState,
} from '@/services/discordService';
import { saveDiscordLink } from '@/services/userService';

export function DiscordCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading, refreshProfile } = useAuth();
  const { t } = useLanguage();

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState(() => t('discord.verifying'));
  const processedRef = useRef(false);

  useEffect(() => {
    if (authLoading || processedRef.current) return;
    processedRef.current = true;

    const run = async () => {
      try {
        const errorParam = searchParams.get('error');
        const code = searchParams.get('code');
        const state = searchParams.get('state');

        if (errorParam) {
          throw new Error(`Discord OAuth error (${errorParam}).`);
        }
        if (!code) {
          throw new Error('Missing Discord authorization code.');
        }
        if (!validateDiscordOAuthState(state)) {
          throw new Error('CSRF state validation failed. Please try again.');
        }
        if (!user) {
          throw new Error('No active Dtowin session found.');
        }

        const pendingUid = getPendingDiscordUid();
        if (pendingUid && pendingUid !== user.uid) {
          throw new Error('Active session does not match the user who initiated linking.');
        }

        setMessage(t('discord.exchanging'));
        const discordUser = await exchangeDiscordCode(code);

        setMessage(t('discord.saving'));
        await saveDiscordLink(user.uid, {
          id: discordUser.id,
          username: discordUser.username,
          avatar: discordUser.avatar,
          discriminator: discordUser.discriminator,
        });

        clearPendingDiscordUid();
        await refreshProfile();

        setStatus('success');
        setMessage(t('discord.success', { name: discordUser.username }));
        window.setTimeout(() => navigate('/perfil', { replace: true }), 1400);
      } catch (err) {
        setStatus('error');
        setMessage(err instanceof Error ? err.message : 'Discord linking failed.');
        window.setTimeout(() => navigate('/perfil', { replace: true }), 3000);
      }
    };

    void run();
  }, [authLoading, navigate, refreshProfile, searchParams, t, user]);

  return (
    <div className="profile-default-banner flex min-h-screen items-center justify-center p-4">
      <div className="glass-card w-full max-w-md rounded-3xl p-8 text-center shadow-2xl">
        <div className="mb-4 flex justify-center">
          {status === 'loading' && <Loader2 className="h-12 w-12 animate-spin text-white" />}
          {status === 'success' && <CheckCircle2 className="h-12 w-12 text-emerald-400" />}
          {status === 'error' && <XCircle className="h-12 w-12 text-red-400" />}
        </div>
        <h1 className="text-xl font-bold text-white">{t('discord.title')}</h1>
        <p className="mt-2 text-sm text-slate-200">{message}</p>
      </div>
    </div>
  );
}
