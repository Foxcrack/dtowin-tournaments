import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Award,
  Edit3,
  ExternalLink,
  Gamepad2,
  Loader2,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Trash2,
  Trophy,
  Upload,
  UserX,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import {
  computeUserGlobalRank,
  getUserProfileByUid,
  getUserTournamentHistory,
  removeLinkedGameAccount,
  saveLinkedTetrioAccount,
  unlinkDiscordAccount,
  updateOwnProfile,
  type UserTournamentHistoryItem,
} from '@/services/userService';
import { getBadgesByIds, getBadgeImageSrc } from '@/services/badgeService';
import { getBannerById, getBannerImageSrc, getVisibleBanners } from '@/services/bannerService';
import { formatTetrioRank, getTetrioRankIconUrl, lookupTetrioAccount } from '@/services/tetrioService';
import { initiateDiscordOAuth } from '@/services/discordService';
import { ENABLED_GAMES } from '@/config/constants';
import type { Badge } from '@/types/badge';
import type { Banner } from '@/types/banner';
import type { UserProfile } from '@/types/user';
import { Modal } from '@/components/common/Modal';
import { Spinner } from '@/components/common/Spinner';
import { StatusBadge } from '@/components/common/StatusBadge';
import { BadgeIcon } from '@/components/common/BadgeIcon';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { compressImageToDataUrl } from '@/utils/image';
import { formatDateOnly, formatDateTimeLocal, getTournamentDate } from '@/utils/date';
import { isValidHttpUrl, resolveUserPhoto } from '@/utils/format';

type ProfileTab = 'badges' | 'tournaments' | 'accounts';

export function ProfilePage() {
  const { uid: paramUid } = useParams<{ uid?: string }>();
  const [searchParams] = useSearchParams();
  const queryUid = searchParams.get('uid');

  const { user, loading: authLoading, openAuthModal, logout, refreshProfile } = useAuth();
  const { t, dateLocale } = useLanguage();
  const { showToast } = useToast();

  const targetUid = paramUid || queryUid || user?.uid || null;
  const isOwnProfile = Boolean(user && targetUid === user.uid);

  const [profileData, setProfileData] = useState<UserProfile | null>(null);
  const [profileBannerUrl, setProfileBannerUrl] = useState<string | null>(null);
  const [globalRank, setGlobalRank] = useState<number | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [history, setHistory] = useState<UserTournamentHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>('badges');

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBannerId, setEditBannerId] = useState<string | null>(null);
  const [editPhotoDataUrl, setEditPhotoDataUrl] = useState<string | null>(null);
  const [availableBanners, setAvailableBanners] = useState<Banner[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);

  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState<string>(ENABLED_GAMES[0].id);
  const [gameAccountInput, setGameAccountInput] = useState('');
  const [gameAccountBusy, setGameAccountBusy] = useState(false);
  const [gameAccountError, setGameAccountError] = useState<string | null>(null);

  const [confirmUnlinkDiscord, setConfirmUnlinkDiscord] = useState(false);
  const [confirmRemoveGame, setConfirmRemoveGame] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!targetUid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setNotFound(false);

    try {
      const fetched = await getUserProfileByUid(targetUid);
      if (!fetched) {
        setProfileData(null);
        setNotFound(true);
        setLoading(false);
        return;
      }

      setProfileData(fetched);

      const badgeIds = fetched.badges ? Object.keys(fetched.badges) : [];
      const [bannerDoc, rank, badgeDocs, tournamentHistory] = await Promise.all([
        fetched.bannerId ? getBannerById(fetched.bannerId) : Promise.resolve(null),
        computeUserGlobalRank(fetched.uid, fetched.puntos),
        getBadgesByIds(badgeIds),
        getUserTournamentHistory(fetched.uid),
      ]);

      setProfileBannerUrl(getBannerImageSrc(bannerDoc));
      setGlobalRank(rank);
      setBadges(badgeDocs);
      setHistory(tournamentHistory);
    } catch (error) {
      console.error('Error loading profile:', error);
      showToast('Error loading profile', 'error');
    } finally {
      setLoading(false);
    }
  }, [targetUid, showToast]);

  useEffect(() => {
    if (!authLoading) {
      void loadProfile();
    }
  }, [authLoading, loadProfile]);

  const openEditModal = async () => {
    if (!profileData) return;
    setEditName(profileData.nombre);
    setEditBannerId(profileData.bannerId ?? null);
    setEditPhotoDataUrl(null);
    setEditOpen(true);

    try {
      const banners = await getVisibleBanners();
      setAvailableBanners(banners);
    } catch {
      setAvailableBanners([]);
    }
  };

  const handlePhotoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      showToast('Max image size is 10 MB.', 'error');
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file, {
        maxWidth: 640,
        maxHeight: 640,
        quality: 0.8,
        mimeType: 'image/jpeg',
      });
      setEditPhotoDataUrl(compressed);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image processing failed', 'error');
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !editName.trim()) {
      showToast(t('auth.enterUsername'), 'error');
      return;
    }

    setSavingProfile(true);
    try {
      await updateOwnProfile(user.uid, {
        nombre: editName,
        bannerId: editBannerId,
        compressedPhotoDataUrl: editPhotoDataUrl,
      });
      await refreshProfile();
      await loadProfile();
      setEditOpen(false);
      showToast(t('profile.updatedToast'), 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Profile update error', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLinkTetrio = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setGameAccountBusy(true);
    setGameAccountError(null);

    try {
      const account = await lookupTetrioAccount(gameAccountInput);
      await saveLinkedTetrioAccount(user.uid, { ...account, linkedFrom: 'profile' });
      await refreshProfile();
      await loadProfile();
      setAddAccountOpen(false);
      setGameAccountInput('');
      showToast(t('profile.tetrioLinkedToast', { name: account.username }), 'success');
    } catch (err) {
      setGameAccountError(err instanceof Error ? err.message : 'Could not link TETR.IO account');
    } finally {
      setGameAccountBusy(false);
    }
  };

  const handleRefreshTetrio = async () => {
    const username = profileData?.gameAccounts?.tetrio?.username;
    if (!user || !username) return;
    setGameAccountBusy(true);
    try {
      const updated = await lookupTetrioAccount(username);
      await saveLinkedTetrioAccount(user.uid, {
        ...updated,
        linkedFrom: profileData.gameAccounts?.tetrio?.linkedFrom || 'profile',
      });
      await refreshProfile();
      await loadProfile();
      showToast(t('profile.tetrioRefreshedToast'), 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'TETR.IO refresh error', 'error');
    } finally {
      setGameAccountBusy(false);
    }
  };

  const handleConfirmUnlinkDiscord = async () => {
    if (!user) return;
    try {
      await unlinkDiscordAccount(user.uid);
      await refreshProfile();
      await loadProfile();
      setConfirmUnlinkDiscord(false);
      showToast(t('profile.discordUnlinkedToast'), 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error unlinking Discord', 'error');
    }
  };

  const handleConfirmRemoveGame = async () => {
    if (!user || !confirmRemoveGame) return;
    try {
      await removeLinkedGameAccount(user.uid, confirmRemoveGame);
      await refreshProfile();
      await loadProfile();
      setConfirmRemoveGame(null);
      showToast(t('profile.gameUnlinkedToast'), 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error unlinking account', 'error');
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" label={t('profile.loading')} />
      </div>
    );
  }

  if (!targetUid) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="glass-card rounded-3xl p-8">
          <h1 className="text-2xl font-bold text-white">{t('profile.loginTitle')}</h1>
          <p className="mt-2 text-sm text-slate-400">{t('profile.loginDesc')}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="brand-gradient rounded-full px-6 py-2.5 text-sm font-semibold text-white"
            >
              {t('common.login')}
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              {t('common.register')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !profileData) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="glass-card rounded-3xl p-8">
          <UserX className="mx-auto mb-3 h-12 w-12 text-slate-500" />
          <h1 className="text-2xl font-bold text-white">{t('profile.notFoundTitle')}</h1>
          <p className="mt-2 text-sm text-slate-400">{t('profile.notFoundDesc')}</p>
        </div>
      </div>
    );
  }

  const avatarSrc = resolveUserPhoto(profileData);
  const tetrioAccount = profileData.gameAccounts?.tetrio;
  const tetrioRankIcon = getTetrioRankIconUrl(tetrioAccount?.rank);

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0f1422] shadow-2xl">
        <div
          className={`relative p-8 sm:p-10 ${profileBannerUrl ? '' : 'profile-default-banner'}`}
          style={
            profileBannerUrl
              ? {
                  backgroundImage: `linear-gradient(to top, rgba(8,11,20,0.9), rgba(8,11,20,0.35)), url(${profileBannerUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : undefined
          }
        >
          <div className="relative z-10 flex flex-col items-center gap-5 sm:flex-row">
            <img
              src={avatarSrc}
              alt={profileData.nombre}
              className="h-24 w-24 rounded-full border-4 border-white/90 object-cover shadow-2xl"
            />
            <div className="text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h1 className="text-3xl font-black text-white drop-shadow">{profileData.nombre}</h1>
                {profileData.isHost && (
                  <span className="rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-200 backdrop-blur-sm">
                    Host / Staff
                  </span>
                )}
              </div>
              {profileData.discord?.username && (
                <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-indigo-200 backdrop-blur-sm">
                  <MessageSquare className="h-3.5 w-3.5 text-[#5865F2]" />
                  @{profileData.discord.username}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-white/5 border-b border-white/10 bg-slate-950/40 sm:grid-cols-4 sm:divide-y-0">
          <div className="p-5 text-center">
            <p className="text-xs font-medium text-slate-400">{t('profile.points')}</p>
            <p className="mt-1 text-2xl font-black text-white">
              {profileData.puntos.toLocaleString(dateLocale)}
            </p>
          </div>
          <div className="p-5 text-center">
            <p className="text-xs font-medium text-slate-400">{t('profile.tournaments')}</p>
            <p className="mt-1 text-2xl font-black text-white">{history.length}</p>
          </div>
          <div className="p-5 text-center">
            <p className="text-xs font-medium text-slate-400">{t('profile.wins')}</p>
            <p className="mt-1 text-2xl font-black text-white">{profileData.victorias}</p>
          </div>
          <div className="p-5 text-center">
            <p className="text-xs font-medium text-slate-400">{t('profile.ranking')}</p>
            <p className="mt-1 text-2xl font-black text-blue-400">
              {globalRank ? `#${globalRank}` : t('common.unranked')}
            </p>
          </div>
        </div>

        {isOwnProfile && (
          <div className="flex flex-wrap justify-end gap-3 border-b border-white/10 px-6 py-4">
            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              <Edit3 className="h-4 w-4" />
              {t('profile.editProfile')}
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/15 px-4 py-2 text-sm font-semibold text-red-300 transition hover:bg-red-500/25"
            >
              <LogOut className="h-4 w-4" />
              {t('common.logout')}
            </button>
          </div>
        )}

        <div className="p-6">
          <div className="mb-6 flex flex-wrap gap-2 border-b border-white/10 pb-3">
            {(
              [
                { id: 'badges', label: t('profile.tabBadges', { count: badges.length }), icon: Award },
                {
                  id: 'tournaments',
                  label: t('profile.tabTournaments', { count: history.length }),
                  icon: Trophy,
                },
                { id: 'accounts', label: t('profile.tabAccounts'), icon: Gamepad2 },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  activeTab === id
                    ? 'bg-blue-600 text-white shadow'
                    : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'badges' && (
            <div>
              {badges.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center text-sm text-slate-400">
                  {t('profile.noBadges')}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {badges.map((badge) => {
                    const imgSrc = getBadgeImageSrc(badge);
                    return (
                      <div
                        key={badge.id}
                        className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-slate-900/70 p-4"
                      >
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={badge.nombre}
                            className="h-12 w-12 shrink-0 rounded-xl object-contain"
                          />
                        ) : (
                          <div
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow"
                            style={{ backgroundColor: badge.color }}
                          >
                            <BadgeIcon name={badge.icono} className="h-6 w-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-bold text-white">{badge.nombre}</h4>
                          {badge.descripcion && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">
                              {badge.descripcion}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'tournaments' && (
            <div>
              {history.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center text-sm text-slate-400">
                  {t('profile.noTournaments')}
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map(({ tournament, registration }) => (
                    <div
                      key={tournament.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-base font-bold text-white">{tournament.nombre}</h4>
                          <StatusBadge status={tournament.estado} />
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {formatDateOnly(getTournamentDate(tournament), dateLocale)} · Nick:{' '}
                          <span className="text-slate-200">{registration.gameUsername}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {registration.posicion && (
                          <span className="rounded-lg border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
                            {t('profile.positionLabel', { pos: String(registration.posicion) })}
                          </span>
                        )}
                        <span className="rounded-lg border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-300">
                          +{registration.puntos || 0} {t('common.pts')}
                        </span>
                        {isValidHttpUrl(tournament.bracketsLink) && (
                          <a
                            href={tournament.bracketsLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-600/20 px-3 py-1 text-xs font-semibold text-violet-200 transition hover:bg-violet-600/35"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Bracket
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'accounts' && (
            <div className="space-y-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-lg font-bold text-white">{t('profile.accountsTitle')}</h3>
                  <p className="text-xs text-slate-400">{t('profile.accountsSub')}</p>
                </div>
                {isOwnProfile && !tetrioAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddAccountOpen((v) => !v);
                      setGameAccountError(null);
                    }}
                    className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
                  >
                    <Plus className="h-4 w-4" />
                    {t('profile.addAccount')}
                  </button>
                )}
              </div>

              {isOwnProfile && addAccountOpen && (
                <form
                  onSubmit={handleLinkTetrio}
                  className="rounded-2xl border border-indigo-500/30 bg-slate-900/90 p-5"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        {t('profile.enabledGame')}
                      </label>
                      <select
                        value={selectedGameId}
                        onChange={(e) => setSelectedGameId(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                      >
                        {ENABLED_GAMES.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                        {t('profile.gameUsername')}
                      </label>
                      <input
                        type="text"
                        required
                        value={gameAccountInput}
                        onChange={(e) => setGameAccountInput(e.target.value)}
                        placeholder="osk"
                        className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  {gameAccountError && (
                    <p className="mt-3 text-sm text-red-400">{gameAccountError}</p>
                  )}
                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAddAccountOpen(false)}
                      className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                    >
                      {t('common.cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={gameAccountBusy}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                    >
                      {gameAccountBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      {t('profile.linkAccount')}
                    </button>
                  </div>
                </form>
              )}

              {tetrioAccount ? (
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <img
                      src={tetrioAccount.avatarUrl || ENABLED_GAMES[0].iconUrl}
                      alt={tetrioAccount.username}
                      className="h-12 w-12 rounded-xl border border-white/10 object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold tracking-wider text-indigo-400 uppercase">
                          TETR.IO
                        </span>
                        <span className="text-base font-bold text-white">
                          {tetrioAccount.username}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          {tetrioRankIcon && <img src={tetrioRankIcon} alt="" className="h-4 w-4" />}
                          {t('profile.rank')}: {formatTetrioRank(tetrioAccount.rank)}
                        </span>
                        <span>
                          TR:{' '}
                          {typeof tetrioAccount.tr === 'number' && tetrioAccount.tr >= 0
                            ? tetrioAccount.tr.toFixed(2)
                            : t('common.noTr')}
                        </span>
                        {tetrioAccount.updatedAt && (
                          <span className="text-slate-500">
                            {t('profile.updated')}:{' '}
                            {formatDateTimeLocal(tetrioAccount.updatedAt, undefined, dateLocale)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isOwnProfile && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={gameAccountBusy}
                        onClick={handleRefreshTetrio}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${gameAccountBusy ? 'animate-spin' : ''}`} />
                        {t('profile.refresh')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveGame('tetrio')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/25"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t('profile.unlink')}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-sm text-slate-400">
                  {t('profile.noAccounts')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={t('profile.editTitle')}
        subtitle={t('profile.editSubtitle')}
        size="md"
      >
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-200">
              {t('auth.username')}
            </label>
            <input
              type="text"
              required
              maxLength={40}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">
              {t('profile.photoLabel')}
            </label>
            <div className="flex items-center gap-4">
              <img
                src={editPhotoDataUrl || avatarSrc}
                alt="Preview"
                className="h-16 w-16 rounded-full border-2 border-white/15 object-cover"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-500">
                <Upload className="h-4 w-4" />
                {t('profile.changePhoto')}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />
              </label>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">{t('profile.photoHint')}</p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">
              {t('profile.bannerLabel')}
            </label>
            <div className="grid max-h-44 grid-cols-2 gap-2.5 overflow-y-auto rounded-xl border border-white/10 bg-slate-900/70 p-2.5">
              <button
                type="button"
                onClick={() => setEditBannerId(null)}
                className={`profile-default-banner flex h-16 items-center justify-center rounded-lg border text-xs font-semibold transition ${
                  !editBannerId
                    ? 'border-orange-500 text-white ring-2 ring-orange-500/50'
                    : 'border-white/10 text-white/80 opacity-75 hover:opacity-100'
                }`}
              >
                {t('profile.defaultBanner')}
              </button>
              {availableBanners.map((banner) => {
                const src = getBannerImageSrc(banner);
                if (!src) return null;
                const selected = editBannerId === banner.id;
                return (
                  <button
                    key={banner.id}
                    type="button"
                    onClick={() => setEditBannerId(banner.id)}
                    className={`relative h-16 overflow-hidden rounded-lg border transition ${
                      selected
                        ? 'border-orange-500 ring-2 ring-orange-500/60'
                        : 'border-white/10 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img src={src} alt={banner.nombre} className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      {banner.nombre}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">
              {t('profile.discordLabel')}
            </label>
            <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-slate-900/70 p-3.5">
              {profileData.discord?.username ? (
                <div className="flex items-center justify-between">
                  <div className="text-xs">
                    <p className="font-semibold text-white">@{profileData.discord.username}</p>
                    <p className="text-slate-400">ID: {profileData.discord.id}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmUnlinkDiscord(true)}
                    className="rounded-lg border border-red-500/30 bg-red-600/20 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-600/35"
                  >
                    {t('profile.unlink')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => user && initiateDiscordOAuth(user.uid)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5865F2] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4752C4]"
                >
                  <MessageSquare className="h-4 w-4" />
                  {t('profile.linkDiscord')}
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-xl border border-white/10 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60"
            >
              {savingProfile ? t('common.saving') : t('common.saveChanges')}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmUnlinkDiscord}
        title={t('profile.unlinkDiscordTitle')}
        description={t('profile.unlinkDiscordDesc')}
        confirmLabel={t('profile.unlink')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleConfirmUnlinkDiscord}
        onCancel={() => setConfirmUnlinkDiscord(false)}
      />

      <ConfirmDialog
        open={confirmRemoveGame !== null}
        title={t('profile.unlinkGameTitle')}
        description={t('profile.unlinkGameDesc')}
        confirmLabel={t('profile.unlink')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleConfirmRemoveGame}
        onCancel={() => setConfirmRemoveGame(null)}
      />
    </section>
  );
}
