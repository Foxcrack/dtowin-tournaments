import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  Edit3,
  Eye,
  EyeOff,
  Link as LinkIcon,
  MessageSquare,
  Plus,
  Save,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import {
  createTournament,
  deleteTournament,
  getAllTournaments,
  getTournamentRegistrationsCount,
  updateTournament,
  updateTournamentStatus,
} from '@/services/tournamentService';
import { getAllBanners, getBannerImageSrc } from '@/services/bannerService';
import { getAllBadges, getBadgeImageSrc, getTournamentBadges } from '@/services/badgeService';
import { TETRIO_RANK_CAP_OPTIONS, TOURNAMENT_STATUSES } from '@/config/constants';
import type { Tournament, TournamentFormInput, TournamentStatus } from '@/types/tournament';
import type { Badge, TournamentBadgePosition } from '@/types/badge';
import type { Banner } from '@/types/banner';
import { StatusBadge } from '@/components/common/StatusBadge';
import { BadgeIcon } from '@/components/common/BadgeIcon';
import { Spinner } from '@/components/common/Spinner';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import {
  formatDateTimeLocal,
  getTournamentDate,
  toDateTimeLocalInputValue,
} from '@/utils/date';
import { extractChallongeSlug } from '@/utils/format';

const EMPTY_FORM: TournamentFormInput = {
  nombre: '',
  descripcion: '',
  juego: 'tetrio',
  rankCap: '',
  fechaHoraLocal: '',
  capacidad: null,
  estado: 'Próximamente',
  puntos1: 5,
  puntos2: 3,
  puntos3: 1,
  bannerId: null,
  bracketsLink: '',
  twitchLink: '',
  discordLink: '',
  visible: true,
  challongeUrl: '',
  challongeUsername: '',
  challongeApiKey: '',
  badges: { first: '', second: '', top3: '', all: '' },
};

const POSITION_LABELS: { key: TournamentBadgePosition; label: string }[] = [
  { key: 'first', label: '1er Lugar' },
  { key: 'second', label: '2do Lugar' },
  { key: 'top3', label: '3er Lugar' },
  { key: 'all', label: 'Participación' },
];

export function AdminTournamentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [banners, setBanners] = useState<Banner[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTournament, setEditingTournament] = useState<Tournament | null>(null);
  const [form, setForm] = useState<TournamentFormInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [badgePickerPos, setBadgePickerPos] = useState<TournamentBadgePosition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Tournament | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [torneosList, bannersList, badgesList] = await Promise.all([
        getAllTournaments(),
        getAllBanners(),
        getAllBadges(),
      ]);
      setTournaments(torneosList);
      setBanners(bannersList);
      setBadges(badgesList);

      const countPairs = await Promise.all(
        torneosList.map(async (t) => [t.id, await getTournamentRegistrationsCount(t.id)] as const),
      );
      setCounts(Object.fromEntries(countPairs));
    } catch (error) {
      console.error('Error cargando torneos admin:', error);
      showToast('Error al cargar la lista de torneos.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const startEdit = useCallback(async (tournament: Tournament) => {
    setEditingTournament(tournament);
    const tb = await getTournamentBadges(tournament.id).catch(() => []);
    const badgeMap = { first: '', second: '', top3: '', all: '' };
    for (const item of tb) {
      badgeMap[item.position] = item.badgeId;
    }

    setForm({
      nombre: tournament.nombre,
      descripcion: tournament.descripcion || '',
      juego: tournament.juego || 'tetrio',
      rankCap: tournament.rankCap || '',
      fechaHoraLocal: toDateTimeLocalInputValue(getTournamentDate(tournament)),
      capacidad: tournament.capacidad ?? null,
      estado: tournament.estado,
      puntos1: tournament.puntosPosicion?.[1] ?? 5,
      puntos2: tournament.puntosPosicion?.[2] ?? 3,
      puntos3: tournament.puntosPosicion?.[3] ?? 1,
      bannerId: tournament.bannerId ?? null,
      bracketsLink: tournament.bracketsLink || '',
      twitchLink: tournament.twitchLink || '',
      discordLink: tournament.discordLink || '',
      visible: tournament.visible !== false,
      challongeUrl: tournament.challonge?.url || '',
      challongeUsername: tournament.challonge?.username || '',
      challongeApiKey: '',
      badges: badgeMap,
    });
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Support deep link `/admin/torneos?edit=<id>` from dashboard
  useEffect(() => {
    const editId = searchParams.get('edit');
    if (editId && tournaments.length > 0 && !formOpen) {
      const found = tournaments.find((t) => t.id === editId);
      if (found) {
        void startEdit(found);
        setSearchParams({}, { replace: true });
      }
    }
  }, [searchParams, tournaments, formOpen, startEdit, setSearchParams]);

  const openCreateForm = () => {
    setEditingTournament(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.nombre.trim()) {
      showToast('El nombre del torneo es obligatorio.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editingTournament) {
        await updateTournament(
          editingTournament.id,
          form,
          user.uid,
          editingTournament.challonge?.apiKey,
        );
        showToast('Torneo actualizado correctamente.', 'success');
      } else {
        await createTournament(form, user.uid);
        showToast('Torneo creado correctamente.', 'success');
      }
      setFormOpen(false);
      setEditingTournament(null);
      await loadAll();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Error guardando el torneo.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (torneoId: string, estado: TournamentStatus) => {
    try {
      await updateTournamentStatus(torneoId, estado);
      setTournaments((prev) => prev.map((t) => (t.id === torneoId ? { ...t, estado } : t)));
      showToast(`Estado actualizado a "${estado}".`, 'success');
    } catch {
      showToast('No se pudo actualizar el estado del torneo.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTournament(deleteTarget.id);
      showToast(`Torneo "${deleteTarget.nombre}" eliminado.`, 'success');
      setDeleteTarget(null);
      await loadAll();
    } catch {
      showToast('Error al eliminar el torneo.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const challongeSlugPreview = extractChallongeSlug(form.challongeUrl);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-black text-white">{t('admin.tournaments.title')}</h1>
          <p className="mt-1 text-sm text-slate-400">{t('admin.tournaments.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-blue-500"
        >
          <Plus className="h-4 w-4" />
          {t('admin.tournaments.createBtn')}
        </button>
      </div>

      {/* Create / Edit Form */}
      {formOpen && (
        <div className="glass-card rounded-2xl p-6 shadow-xl">
          <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="text-xl font-bold text-blue-400">
              {editingTournament ? `Editando: ${editingTournament.nombre}` : 'Crear Nuevo Torneo'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Nombre del Torneo *
              </label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
                placeholder="Ej. Torneo de Verano 2026"
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Descripción
              </label>
              <textarea
                rows={2}
                value={form.descripcion}
                onChange={(e) => setForm((f) => ({ ...f, descripcion: e.target.value }))}
                placeholder="Reglas, formato, premios y detalles..."
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Categoría de juego
              </label>
              <select
                value={form.juego}
                onChange={(e) => setForm((f) => ({ ...f, juego: e.target.value }))}
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="tetrio">TETR.IO</option>
                <option value="general">General / Otro</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Fecha y Hora (tu zona local) *
              </label>
              <input
                type="datetime-local"
                required
                value={form.fechaHoraLocal}
                onChange={(e) => setForm((f) => ({ ...f, fechaHoraLocal: e.target.value }))}
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Estado</label>
              <select
                value={form.estado}
                onChange={(e) =>
                  setForm((f) => ({ ...f, estado: e.target.value as TournamentStatus }))
                }
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                {TOURNAMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Capacidad máxima (vacío = ilimitada)
              </label>
              <input
                type="number"
                min={0}
                value={form.capacidad ?? ''}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    capacidad: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                placeholder="Sin límite"
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            {form.juego === 'tetrio' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Rank Cap TETR.IO
                </label>
                <select
                  value={form.rankCap}
                  onChange={(e) => setForm((f) => ({ ...f, rankCap: e.target.value }))}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Sin límite</option>
                  {TETRIO_RANK_CAP_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Link de Brackets
              </label>
              <input
                type="url"
                value={form.bracketsLink}
                onChange={(e) => setForm((f) => ({ ...f, bracketsLink: e.target.value }))}
                placeholder="https://challonge.com/..."
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-purple-300">
                <Tv className="h-3.5 w-3.5 text-[#9146FF]" />
                Transmisión en Twitch (opcional)
              </label>
              <input
                type="text"
                value={form.twitchLink}
                onChange={(e) => setForm((f) => ({ ...f, twitchLink: e.target.value }))}
                placeholder="https://twitch.tv/tu_canal o nombre_canal"
                className="w-full rounded-xl border border-purple-500/25 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#9146FF] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Se mostrará un botón para ver la transmisión en vivo en la tarjeta del torneo.
              </p>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                <MessageSquare className="h-3.5 w-3.5 text-[#5865F2]" />
                Link de Discord del Torneo (opcional)
              </label>
              <input
                type="text"
                value={form.discordLink}
                onChange={(e) => setForm((f) => ({ ...f, discordLink: e.target.value }))}
                placeholder="https://discord.gg/tu_invitacion"
                className="w-full rounded-xl border border-indigo-500/25 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#5865F2] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Invitación al servidor/canal de Discord donde se coordinará el torneo.
              </p>
            </div>

            {/* Points per position */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-xs font-semibold text-slate-300">
                Puntos por posición
              </label>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <span className="mb-1 block text-xs text-slate-400">1° lugar</span>
                  <input
                    type="number"
                    min={0}
                    value={form.puntos1}
                    onChange={(e) => setForm((f) => ({ ...f, puntos1: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <span className="mb-1 block text-xs text-slate-400">2° lugar</span>
                  <input
                    type="number"
                    min={0}
                    value={form.puntos2}
                    onChange={(e) => setForm((f) => ({ ...f, puntos2: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <span className="mb-1 block text-xs text-slate-400">3° lugar</span>
                  <input
                    type="number"
                    min={0}
                    value={form.puntos3}
                    onChange={(e) => setForm((f) => ({ ...f, puntos3: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            {/* Banner Picker */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-xs font-semibold text-slate-300">
                Banner del Torneo
              </label>
              <div className="grid max-h-48 grid-cols-2 gap-2.5 overflow-y-auto rounded-xl border border-white/10 bg-slate-900/70 p-3 sm:grid-cols-3 md:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, bannerId: null }))}
                  className={`flex h-20 items-center justify-center rounded-lg border text-xs font-semibold ${
                    !form.bannerId
                      ? 'border-blue-500 bg-blue-500/20 text-blue-200'
                      : 'border-white/10 bg-slate-950 text-slate-400 hover:border-white/25'
                  }`}
                >
                  Sin banner
                </button>
                {banners.map((b) => {
                  const src = getBannerImageSrc(b);
                  if (!src) return null;
                  const selected = form.bannerId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, bannerId: b.id }))}
                      className={`relative h-20 overflow-hidden rounded-lg border transition ${
                        selected
                          ? 'border-blue-500 ring-2 ring-blue-500/60'
                          : 'border-white/10 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={src} alt={b.nombre} className="h-full w-full object-cover" />
                      <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-1.5 py-0.5 text-[10px] text-white">
                        {b.nombre}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Badges for Positions */}
            <div className="md:col-span-2">
              <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Award className="h-4 w-4 text-amber-400" />
                Badges para Premiación (opcional)
              </label>
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-slate-900/60 p-4 sm:grid-cols-2">
                {POSITION_LABELS.map(({ key, label }) => {
                  const selectedBadge = badges.find((b) => b.id === form.badges[key]);
                  const imgSrc = getBadgeImageSrc(selectedBadge);

                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/70 p-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => setBadgePickerPos(key)}
                        className="flex flex-1 items-center gap-2.5 text-left"
                      >
                        {selectedBadge ? (
                          <>
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt={selectedBadge.nombre}
                                className="h-8 w-8 rounded-lg object-contain"
                              />
                            ) : (
                              <div
                                className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                                style={{ backgroundColor: selectedBadge.color }}
                              >
                                <BadgeIcon name={selectedBadge.icono} className="h-4 w-4" />
                              </div>
                            )}
                            <div>
                              <p className="text-[11px] text-slate-400">{label}</p>
                              <p className="text-xs font-semibold text-white">
                                {selectedBadge.nombre}
                              </p>
                            </div>
                          </>
                        ) : (
                          <div>
                            <p className="text-[11px] text-slate-400">{label}</p>
                            <p className="text-xs text-slate-500">Seleccionar badge...</p>
                          </div>
                        )}
                      </button>

                      {selectedBadge && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              badges: { ...f.badges, [key]: '' },
                            }))
                          }
                          className="rounded-md p-1 text-slate-500 hover:bg-white/10 hover:text-red-400"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Challonge Linking */}
            <div className="md:col-span-2 rounded-xl border border-purple-500/25 bg-purple-950/15 p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-purple-300">
                <LinkIcon className="h-4 w-4" />
                Vinculación con Challonge (opcional)
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">URL del Torneo</label>
                  <input
                    type="url"
                    value={form.challongeUrl}
                    onChange={(e) => setForm((f) => ({ ...f, challongeUrl: e.target.value }))}
                    placeholder="https://challonge.com/es/a5xuji6s"
                    className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Username Organizador</label>
                  <input
                    type="text"
                    value={form.challongeUsername}
                    onChange={(e) => setForm((f) => ({ ...f, challongeUsername: e.target.value }))}
                    placeholder="usuario_challonge"
                    className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    API Key {editingTournament?.challonge?.apiKey ? '(guardada)' : '(opcional)'}
                  </label>
                  <input
                    type="password"
                    value={form.challongeApiKey}
                    onChange={(e) => setForm((f) => ({ ...f, challongeApiKey: e.target.value }))}
                    placeholder={
                      editingTournament?.challonge?.apiKey
                        ? 'Dejar vacío para conservar'
                        : 'Solo para Cloud Functions'
                    }
                    className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              {challongeSlugPreview && (
                <p className="mt-2 text-xs text-emerald-300">
                  Slug detectado: <code className="font-mono">{challongeSlugPreview}</code>
                </p>
              )}
            </div>

            {/* Visibility */}
            <div className="md:col-span-2 flex items-center gap-2.5">
              <input
                id="torneo-visible"
                type="checkbox"
                checked={form.visible}
                onChange={(e) => setForm((f) => ({ ...f, visible: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-500"
              />
              <label htmlFor="torneo-visible" className="text-sm font-medium text-slate-200">
                Torneo visible en la página principal
              </label>
            </div>

            <div className="md:col-span-2 flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-white/10 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving
                  ? 'Guardando...'
                  : editingTournament
                    ? 'Guardar Cambios'
                    : 'Crear Torneo'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tournaments Table */}
      <div className="glass-card overflow-hidden rounded-2xl">
        {loading ? (
          <Spinner label="Cargando torneos..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-slate-900/50 text-xs tracking-wider text-slate-400 uppercase">
                  <th className="px-5 py-3.5 font-semibold">Nombre</th>
                  <th className="px-5 py-3.5 font-semibold">Fecha</th>
                  <th className="px-5 py-3.5 font-semibold">Inscritos</th>
                  <th className="px-5 py-3.5 font-semibold">Estado</th>
                  <th className="px-5 py-3.5 font-semibold">Visible</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {tournaments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                      No hay torneos creados todavía.
                    </td>
                  </tr>
                ) : (
                  tournaments.map((t) => (
                    <tr key={t.id} className="transition hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">{t.nombre}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>
                            {t.juego === 'tetrio' ? 'TETR.IO' : 'General'}
                            {t.rankCap ? ` · Max ${t.rankCap.toUpperCase()}` : ''}
                          </span>
                          {t.twitchLink && (
                            <span className="inline-flex items-center gap-1 rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-purple-300">
                              <Tv className="h-3 w-3" /> Twitch
                            </span>
                          )}
                          {t.discordLink && (
                            <span className="inline-flex items-center gap-1 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                              <MessageSquare className="h-3 w-3" /> Discord
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-300">
                        {formatDateTimeLocal(getTournamentDate(t))}
                      </td>
                      <td className="px-5 py-4 text-slate-300">
                        {counts[t.id] ?? 0} / {t.capacidad ?? '∞'}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Estado de ${t.nombre}`}
                            value={t.estado}
                            onChange={(e) =>
                              handleQuickStatusChange(t.id, e.target.value as TournamentStatus)
                            }
                            className="rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-xs font-medium text-white focus:border-blue-500 focus:outline-none"
                          >
                            {TOURNAMENT_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <StatusBadge status={t.estado} />
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {t.visible !== false ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                            <Eye className="h-3.5 w-3.5" /> Sí
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <EyeOff className="h-3.5 w-3.5" /> Oculto
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(t)}
                            title="Editar"
                            className="rounded-lg border border-blue-500/30 bg-blue-500/15 p-2 text-blue-300 transition hover:bg-blue-500/25"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(t)}
                            title="Eliminar"
                            className="rounded-lg border border-red-500/30 bg-red-500/15 p-2 text-red-300 transition hover:bg-red-500/25"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Badge Picker Modal */}
      <Modal
        open={badgePickerPos !== null}
        onClose={() => setBadgePickerPos(null)}
        title="Seleccionar Badge"
        subtitle="Elige un badge para esta posición del torneo"
        size="md"
      >
        {badges.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No hay badges creados todavía. Crea uno en la sección Badges.
          </p>
        ) : (
          <div className="grid max-h-80 grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-2">
            {badges.map((badge) => {
              const imgSrc = getBadgeImageSrc(badge);
              return (
                <button
                  key={badge.id}
                  type="button"
                  onClick={() => {
                    if (badgePickerPos) {
                      setForm((f) => ({
                        ...f,
                        badges: { ...f.badges, [badgePickerPos]: badge.id },
                      }));
                    }
                    setBadgePickerPos(null);
                  }}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-900 p-3 text-left transition hover:border-blue-500/50 hover:bg-slate-800"
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={badge.nombre}
                      className="h-10 w-10 shrink-0 rounded-lg object-contain"
                    />
                  ) : (
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: badge.color }}
                    >
                      <BadgeIcon name={badge.icono} className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{badge.nombre}</p>
                    <p className="truncate text-xs text-slate-400">{badge.descripcion}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Eliminar Torneo"
        description={`¿Seguro que deseas eliminar "${deleteTarget?.nombre}" junto con sus inscripciones y asignaciones de badges? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar Torneo"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
