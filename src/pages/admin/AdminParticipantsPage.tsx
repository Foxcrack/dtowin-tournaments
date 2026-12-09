import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Eye,
  Minus,
  Plus,
  Search,
  Shield,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import {
  deleteUserDocument,
  getAllUsers,
  getUserTournamentHistory,
  setUserPoints,
  updateUserHostRole,
  type UserTournamentHistoryItem,
} from '@/services/userService';
import {
  getAllTournaments,
  removeUserFromTournament,
} from '@/services/tournamentService';
import {
  assignBadgeToUser,
  getAllBadges,
  getBadgeImageSrc,
  removeBadgeFromUser,
} from '@/services/badgeService';
import type { UserProfile } from '@/types/user';
import type { Tournament } from '@/types/tournament';
import type { Badge } from '@/types/badge';
import { Modal } from '@/components/common/Modal';
import { Spinner } from '@/components/common/Spinner';
import { BadgeIcon } from '@/components/common/BadgeIcon';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { countUserBadges, resolveUserPhoto } from '@/utils/format';
import { formatDateOnly, toDate } from '@/utils/date';

export function AdminParticipantsPage() {
  const { user: currentUser } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [participants, setParticipants] = useState<UserProfile[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [allBadges, setAllBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [selectedHistory, setSelectedHistory] = useState<UserTournamentHistoryItem[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [isHostDraft, setIsHostDraft] = useState(false);
  const [pointsDelta, setPointsDelta] = useState('10');

  // Assign badge sub-modal
  const [badgeModalOpen, setBadgeModalOpen] = useState(false);
  const [pickedBadgeId, setPickedBadgeId] = useState<string>('');
  const [badgeReason, setBadgeReason] = useState('');

  // Confirmations
  const [deleteUserTarget, setDeleteUserTarget] = useState<UserProfile | null>(null);
  const [removeTournamentTarget, setRemoveTournamentTarget] = useState<Tournament | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [users, torneos, badges] = await Promise.all([
        getAllUsers(),
        getAllTournaments(),
        getAllBadges(),
      ]);
      setParticipants(users.sort((a, b) => b.puntos - a.puntos));
      setTournaments(torneos);
      setAllBadges(badges);
    } catch (error) {
      console.error('Error cargando participantes:', error);
      showToast('Error cargando participantes.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeLast30Days = useMemo(() => {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return participants.filter((p) => {
      const d = toDate(p.ultimoLogin || p.updatedAt);
      return d ? d.getTime() >= cutoff : false;
    }).length;
  }, [participants]);

  const totalBadgesCount = useMemo(
    () => participants.reduce((acc, p) => acc + countUserBadges(p.badges), 0),
    [participants],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.uid.toLowerCase().includes(q),
    );
  }, [participants, search]);

  const openDetails = async (participant: UserProfile) => {
    setSelectedUser(participant);
    setIsHostDraft(Boolean(participant.isHost));
    setLoadingDetails(true);
    try {
      const hist = await getUserTournamentHistory(participant.uid);
      setSelectedHistory(hist);
    } catch {
      setSelectedHistory([]);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleSaveRole = async () => {
    if (!selectedUser) return;
    try {
      await updateUserHostRole(selectedUser.docId, isHostDraft);
      const updated = { ...selectedUser, isHost: isHostDraft };
      setSelectedUser(updated);
      setParticipants((prev) => prev.map((p) => (p.docId === updated.docId ? updated : p)));
      showToast('Rol actualizado correctamente.', 'success');
    } catch {
      showToast('No se pudo actualizar el rol.', 'error');
    }
  };

  const handleAdjustPoints = async (direction: 1 | -1) => {
    if (!selectedUser) return;
    const amount = Number.parseInt(pointsDelta, 10);
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('Ingresa una cantidad válida mayor a 0.', 'warning');
      return;
    }

    const nextPoints = Math.max(0, selectedUser.puntos + direction * amount);
    try {
      await setUserPoints(selectedUser.docId, nextPoints);
      const updated = { ...selectedUser, puntos: nextPoints };
      setSelectedUser(updated);
      setParticipants((prev) => prev.map((p) => (p.docId === updated.docId ? updated : p)));
      showToast(
        `${direction > 0 ? '+' : '-'}${amount} puntos aplicados (Total: ${nextPoints}).`,
        'success',
      );
    } catch {
      showToast('No se pudieron ajustar los puntos.', 'error');
    }
  };

  const handleAssignBadge = async () => {
    if (!selectedUser || !pickedBadgeId || !currentUser) return;
    try {
      await assignBadgeToUser(selectedUser.docId, pickedBadgeId, currentUser.uid, badgeReason);
      const nextBadges = {
        ...(selectedUser.badges || {}),
        [pickedBadgeId]: {
          dateAwarded: new Date(),
          awardedBy: currentUser.uid,
          reason: badgeReason || undefined,
        },
      };
      const updated = { ...selectedUser, badges: nextBadges };
      setSelectedUser(updated);
      setParticipants((prev) => prev.map((p) => (p.docId === updated.docId ? updated : p)));
      setBadgeModalOpen(false);
      setPickedBadgeId('');
      setBadgeReason('');
      showToast('Badge asignado correctamente.', 'success');
    } catch {
      showToast('Error al asignar el badge.', 'error');
    }
  };

  const handleRevokeBadge = async (badgeId: string) => {
    if (!selectedUser) return;
    try {
      await removeBadgeFromUser(selectedUser.docId, badgeId);
      const nextBadges = { ...(selectedUser.badges || {}) };
      delete nextBadges[badgeId];
      const updated = { ...selectedUser, badges: nextBadges };
      setSelectedUser(updated);
      setParticipants((prev) => prev.map((p) => (p.docId === updated.docId ? updated : p)));
      showToast('Badge retirado.', 'info');
    } catch {
      showToast('No se pudo retirar el badge.', 'error');
    }
  };

  const handleConfirmRemoveTournament = async () => {
    if (!selectedUser || !removeTournamentTarget) return;
    try {
      await removeUserFromTournament(removeTournamentTarget.id, selectedUser.uid);
      setSelectedHistory((prev) =>
        prev.filter((item) => item.tournament.id !== removeTournamentTarget.id),
      );
      setRemoveTournamentTarget(null);
      showToast('Participante removido del torneo.', 'success');
    } catch {
      showToast('No se pudo remover al participante del torneo.', 'error');
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteUserTarget) return;
    try {
      await deleteUserDocument(deleteUserTarget.docId);
      setParticipants((prev) => prev.filter((p) => p.docId !== deleteUserTarget.docId));
      if (selectedUser?.docId === deleteUserTarget.docId) setSelectedUser(null);
      setDeleteUserTarget(null);
      showToast('Documento de usuario eliminado.', 'success');
    } catch {
      showToast('Error al eliminar usuario.', 'error');
    }
  };

  const selectedBadgeIds = selectedUser?.badges ? Object.keys(selectedUser.badges) : [];
  const badgeById = useMemo(
    () => Object.fromEntries(allBadges.map((b) => [b.id, b])),
    [allBadges],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-black text-white">{t('admin.participants.title')}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {t('admin.participants.subtitle', { count: tournaments.length })}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('admin.participants.searchPlaceholder')}
            className="w-full rounded-xl border border-white/10 bg-[#111827] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-card flex items-center justify-between rounded-2xl p-5">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Total Participantes</p>
            <p className="mt-1 text-2xl font-black text-white">{participants.length}</p>
          </div>
          <Users className="h-7 w-7 text-blue-400" />
        </div>
        <div className="glass-card flex items-center justify-between rounded-2xl p-5">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Activos (30 días)</p>
            <p className="mt-1 text-2xl font-black text-white">{activeLast30Days}</p>
          </div>
          <UserCheck className="h-7 w-7 text-emerald-400" />
        </div>
        <div className="glass-card flex items-center justify-between rounded-2xl p-5">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Badges Otorgados</p>
            <p className="mt-1 text-2xl font-black text-white">{totalBadgesCount}</p>
          </div>
          <Award className="h-7 w-7 text-purple-400" />
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden rounded-2xl">
        {loading ? (
          <Spinner label="Cargando participantes..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-slate-900/50 text-xs tracking-wider text-slate-400 uppercase">
                  <th className="px-5 py-3.5 font-semibold">Jugador</th>
                  <th className="px-5 py-3.5 font-semibold">Rol</th>
                  <th className="px-5 py-3.5 font-semibold">Puntos</th>
                  <th className="px-5 py-3.5 font-semibold">Badges</th>
                  <th className="px-5 py-3.5 font-semibold">Último acceso</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((p) => (
                  <tr key={p.docId} className="transition hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveUserPhoto(p)}
                          alt={p.nombre}
                          className="h-9 w-9 rounded-full border border-white/15 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{p.nombre}</p>
                          <p className="truncate text-xs text-slate-400">{p.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {p.isHost ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                          <Shield className="h-3 w-3" /> Host
                        </span>
                      ) : (
                        <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-slate-400">
                          Jugador
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-blue-300">{p.puntos}</td>
                    <td className="px-5 py-3.5 text-slate-300">{countUserBadges(p.badges)}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-400">
                      {formatDateOnly(p.ultimoLogin || p.updatedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openDetails(p)}
                          className="rounded-lg border border-blue-500/30 bg-blue-500/15 p-2 text-blue-300 transition hover:bg-blue-500/25"
                          title="Ver detalles"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteUserTarget(p)}
                          className="rounded-lg border border-red-500/30 bg-red-500/15 p-2 text-red-300 transition hover:bg-red-500/25"
                          title="Eliminar"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Participant Details Modal */}
      <Modal
        open={selectedUser !== null}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.nombre}
        subtitle={selectedUser?.email}
        size="xl"
      >
        {selectedUser && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Info */}
              <div className="rounded-xl border border-white/10 bg-slate-900/70 p-4 text-xs space-y-2">
                <h4 className="border-b border-white/10 pb-2 text-sm font-bold text-white">
                  Información
                </h4>
                <p className="flex justify-between gap-2">
                  <span className="text-slate-400">UID:</span>
                  <span className="truncate font-mono text-slate-200">{selectedUser.uid}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400">Registro:</span>
                  <span className="text-slate-200">{formatDateOnly(selectedUser.createdAt)}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400">Puntos actuales:</span>
                  <span className="font-bold text-blue-300">{selectedUser.puntos}</span>
                </p>
              </div>

              {/* Role */}
              <div className="rounded-xl border border-white/10 bg-slate-900/70 p-4">
                <h4 className="border-b border-white/10 pb-2 text-sm font-bold text-white">
                  Rol de Usuario
                </h4>
                <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
                  <input
                    type="checkbox"
                    checked={isHostDraft}
                    onChange={(e) => setIsHostDraft(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-500"
                  />
                  Permisos de Host (Admin)
                </label>
                <button
                  type="button"
                  onClick={handleSaveRole}
                  className="mt-4 w-full rounded-lg bg-blue-600 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  Guardar Rol
                </button>
              </div>

              {/* Points Adjust */}
              <div className="rounded-xl border border-white/10 bg-slate-900/70 p-4">
                <h4 className="border-b border-white/10 pb-2 text-sm font-bold text-white">
                  Ajuste de Puntos
                </h4>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={pointsDelta}
                    onChange={(e) => setPointsDelta(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-1.5 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleAdjustPoints(1)}
                    className="rounded-lg bg-emerald-600 p-2 text-white hover:bg-emerald-500"
                    title="Sumar puntos"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjustPoints(-1)}
                    className="rounded-lg bg-red-600 p-2 text-white hover:bg-red-500"
                    title="Restar puntos"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Tournaments */}
            <div>
              <h4 className="mb-2.5 text-sm font-bold text-white">Torneos Participados</h4>
              {loadingDetails ? (
                <Spinner size="sm" />
              ) : selectedHistory.length === 0 ? (
                <p className="rounded-xl border border-white/5 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
                  Sin participaciones confirmadas en torneos.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedHistory.map(({ tournament, registration }) => (
                    <div
                      key={tournament.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-4 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-white">{tournament.nombre}</p>
                        <p className="text-slate-400">
                          Nick: {registration.gameUsername} · {registration.puntos} pts
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRemoveTournamentTarget(tournament)}
                        className="rounded-lg bg-red-500/15 px-2.5 py-1 font-semibold text-red-300 hover:bg-red-500/25"
                      >
                        Expulsar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Badges */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">
                  Badges Obtenidos ({selectedBadgeIds.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setBadgeModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Asignar Badge
                </button>
              </div>

              {selectedBadgeIds.length === 0 ? (
                <p className="rounded-xl border border-white/5 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
                  Este jugador no tiene badges asignados.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {selectedBadgeIds.map((badgeId) => {
                    const badge = badgeById[badgeId];
                    const imgSrc = getBadgeImageSrc(badge);
                    return (
                      <div
                        key={badgeId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/70 p-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={badge?.nombre}
                              className="h-8 w-8 shrink-0 rounded-lg object-contain"
                            />
                          ) : (
                            <div
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                              style={{ backgroundColor: badge?.color || '#ff6b1a' }}
                            >
                              <BadgeIcon name={badge?.icono} className="h-4 w-4" />
                            </div>
                          )}
                          <span className="truncate text-xs font-semibold text-white">
                            {badge?.nombre || badgeId}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRevokeBadge(badgeId)}
                          className="rounded-md p-1 text-slate-400 hover:bg-red-500/20 hover:text-red-300"
                          title="Retirar badge"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Assign Badge Modal */}
      <Modal
        open={badgeModalOpen}
        onClose={() => setBadgeModalOpen(false)}
        title="Asignar Badge"
        size="md"
      >
        <div className="space-y-4">
          <div className="grid max-h-60 grid-cols-2 gap-2.5 overflow-y-auto">
            {allBadges.map((b) => {
              const imgSrc = getBadgeImageSrc(b);
              const selected = pickedBadgeId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setPickedBadgeId(b.id)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                    selected
                      ? 'border-blue-500 bg-blue-500/15'
                      : 'border-white/10 bg-slate-900 hover:border-white/25'
                  }`}
                >
                  {imgSrc ? (
                    <img src={imgSrc} alt={b.nombre} className="h-8 w-8 rounded-lg object-contain" />
                  ) : (
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: b.color }}
                    >
                      <BadgeIcon name={b.icono} className="h-4 w-4" />
                    </div>
                  )}
                  <span className="truncate text-xs font-semibold text-white">{b.nombre}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Motivo (opcional)
            </label>
            <input
              type="text"
              value={badgeReason}
              onChange={(e) => setBadgeReason(e.target.value)}
              placeholder="Ej. Ganador del Torneo de Primavera"
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>

          <button
            type="button"
            disabled={!pickedBadgeId}
            onClick={handleAssignBadge}
            className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-40"
          >
            Confirmar Asignación
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={removeTournamentTarget !== null}
        title="Expulsar del Torneo"
        description={`¿Seguro que deseas eliminar la inscripción de ${selectedUser?.nombre} en "${removeTournamentTarget?.nombre}"?`}
        confirmLabel="Expulsar"
        onConfirm={handleConfirmRemoveTournament}
        onCancel={() => setRemoveTournamentTarget(null)}
      />

      <ConfirmDialog
        open={deleteUserTarget !== null}
        title="Eliminar Usuario"
        description={`¿Seguro que deseas eliminar el documento de "${deleteUserTarget?.nombre}" de Firestore?`}
        confirmLabel="Eliminar"
        onConfirm={handleConfirmDeleteUser}
        onCancel={() => setDeleteUserTarget(null)}
      />
    </div>
  );
}
