import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  RefreshCw,
  Search,
  Swords,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/contexts/ToastContext';
import { getAllTournaments } from '@/services/tournamentService';
import {
  addMatchPairing,
  getTournamentParticipants,
  removeMatchPairing,
  syncTournamentWithChallonge,
  updateParticipantResult,
} from '@/services/resultService';
import type { Tournament, TournamentRegistration } from '@/types/tournament';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { Spinner } from '@/components/common/Spinner';
import { formatDateOnly, getTournamentDate } from '@/utils/date';

type StatusFilter = 'todos' | 'En Progreso' | 'Finalizado';

function formatPositionLabel(pos: number | string | null | undefined): string {
  if (pos === null || pos === undefined || pos === '') return 'Pendiente';
  if (pos === 'no_clasificado') return 'No clasificado';
  if (pos === 'descalificado') return 'Descalificado';
  return `#${pos}`;
}

export function AdminResultsPage() {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [searchTournament, setSearchTournament] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');

  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  const [participants, setParticipants] = useState<TournamentRegistration[]>([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [searchParticipant, setSearchParticipant] = useState('');

  // Edit Result Modal
  const [editTarget, setEditTarget] = useState<TournamentRegistration | null>(null);
  const [editPuntos, setEditPuntos] = useState(0);
  const [editPosicion, setEditPosicion] = useState('');
  const [editVictorias, setEditVictorias] = useState(0);
  const [editDerrotas, setEditDerrotas] = useState(0);
  const [editCheckIn, setEditCheckIn] = useState(false);
  const [syncPointsToProfile, setSyncPointsToProfile] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

  // Match Pairing Modal
  const [pairingPlayer, setPairingPlayer] = useState<TournamentRegistration | null>(null);
  const [opponentId, setOpponentId] = useState('');
  const [scoreSelf, setScoreSelf] = useState(0);
  const [scoreOpponent, setScoreOpponent] = useState(0);
  const [savingPairing, setSavingPairing] = useState(false);

  // Challonge Sync
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncingChallonge, setSyncingChallonge] = useState(false);

  useEffect(() => {
    getAllTournaments()
      .then(setTournaments)
      .catch(() => showToast('Error al cargar torneos.', 'error'))
      .finally(() => setLoadingTournaments(false));
  }, [showToast]);

  const loadParticipants = useCallback(
    async (tournament: Tournament) => {
      setSelectedTournament(tournament);
      setLoadingParticipants(true);
      try {
        const list = await getTournamentParticipants(tournament.id);
        setParticipants(list);
      } catch {
        showToast('Error al cargar participantes del torneo.', 'error');
      } finally {
        setLoadingParticipants(false);
      }
    },
    [showToast],
  );

  const filteredTournaments = useMemo(() => {
    const q = searchTournament.trim().toLowerCase();
    return tournaments.filter((t) => {
      const matchesStatus = statusFilter === 'todos' || t.estado === statusFilter;
      const matchesName = !q || t.nombre.toLowerCase().includes(q);
      return matchesStatus && matchesName;
    });
  }, [tournaments, searchTournament, statusFilter]);

  const filteredParticipants = useMemo(() => {
    const q = searchParticipant.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter(
      (p) =>
        p.userName.toLowerCase().includes(q) ||
        p.gameUsername.toLowerCase().includes(q) ||
        p.discordUsername.toLowerCase().includes(q),
    );
  }, [participants, searchParticipant]);

  const openEditResult = (participant: TournamentRegistration) => {
    setEditTarget(participant);
    setEditPuntos(participant.puntos || 0);
    setEditPosicion(
      participant.posicion !== null && participant.posicion !== undefined
        ? String(participant.posicion)
        : '',
    );
    setEditVictorias(participant.victorias || 0);
    setEditDerrotas(participant.derrotas || 0);
    setEditCheckIn(Boolean(participant.asistenciaConfirmada));
    setSyncPointsToProfile(true);
  };

  const handleSaveResult = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTournament || !editTarget) return;

    setSavingEdit(true);
    try {
      const parsedPos =
        editPosicion === '' ||
        editPosicion === 'no_clasificado' ||
        editPosicion === 'descalificado'
          ? editPosicion || null
          : Number.isNaN(Number(editPosicion))
            ? editPosicion
            : Number(editPosicion);

      await updateParticipantResult({
        torneoId: selectedTournament.id,
        participantId: editTarget.id,
        puntos: Number(editPuntos) || 0,
        posicion: parsedPos,
        victorias: Number(editVictorias) || 0,
        derrotas: Number(editDerrotas) || 0,
        asistenciaConfirmada: editCheckIn,
        syncPointsDeltaToUser: syncPointsToProfile,
        previousPuntos: editTarget.puntos || 0,
      });

      showToast('Resultado actualizado correctamente.', 'success');
      setEditTarget(null);
      await loadParticipants(selectedTournament);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Error guardando resultado.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddPairing = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTournament || !pairingPlayer || !opponentId) return;
    const opponent = participants.find((p) => p.id === opponentId);
    if (!opponent) return;

    setSavingPairing(true);
    try {
      await addMatchPairing({
        torneoId: selectedTournament.id,
        playerA: pairingPlayer,
        playerB: opponent,
        scoreA: Number(scoreSelf) || 0,
        scoreB: Number(scoreOpponent) || 0,
      });
      showToast('Emparejamiento registrado en ambos jugadores.', 'success');
      setOpponentId('');
      setScoreSelf(0);
      setScoreOpponent(0);
      await loadParticipants(selectedTournament);
      const refreshed = (await getTournamentParticipants(selectedTournament.id)).find(
        (p) => p.id === pairingPlayer.id,
      );
      if (refreshed) setPairingPlayer(refreshed);
    } catch {
      showToast('Error al registrar el emparejamiento.', 'error');
    } finally {
      setSavingPairing(false);
    }
  };

  const handleDeletePairing = async (matchIndex: number) => {
    if (!selectedTournament || !pairingPlayer) return;
    try {
      await removeMatchPairing(selectedTournament.id, pairingPlayer.id, matchIndex);
      const refreshedList = await getTournamentParticipants(selectedTournament.id);
      setParticipants(refreshedList);
      const updated = refreshedList.find((p) => p.id === pairingPlayer.id) || null;
      setPairingPlayer(updated);
      showToast('Emparejamiento eliminado.', 'info');
    } catch {
      showToast('No se pudo eliminar el emparejamiento.', 'error');
    }
  };

  const handleRunChallongeSync = async () => {
    if (!selectedTournament) return;
    setSyncingChallonge(true);
    try {
      const { processed } = await syncTournamentWithChallonge(
        selectedTournament.id,
        Boolean(selectedTournament.resultadosSincronizados),
      );
      showToast(`Sincronización completa: ${processed} participantes procesados.`, 'success');
      setSyncModalOpen(false);
      const updatedTournament = { ...selectedTournament, resultadosSincronizados: true };
      setSelectedTournament(updatedTournament);
      setTournaments((prev) =>
        prev.map((t) => (t.id === updatedTournament.id ? updatedTournament : t)),
      );
      await loadParticipants(updatedTournament);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Error al sincronizar con Challonge.',
        'error',
      );
    } finally {
      setSyncingChallonge(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-white">{t('admin.results.title')}</h1>
        <p className="mt-1 text-sm text-slate-400">{t('admin.results.subtitle')}</p>
      </div>

      {!selectedTournament ? (
        <>
          {/* Filters */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="glass-card rounded-2xl p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchTournament}
                  onChange={(e) => setSearchTournament(e.target.value)}
                  placeholder="Buscar torneo por nombre..."
                  className="w-full rounded-xl border border-white/10 bg-slate-900 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="glass-card flex items-center gap-2 rounded-2xl p-4">
              {(['todos', 'En Progreso', 'Finalizado'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                    statusFilter === status
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {status === 'todos' ? 'Todos' : status}
                </button>
              ))}
            </div>
          </div>

          {/* Tournament Cards */}
          {loadingTournaments ? (
            <Spinner label="Cargando torneos..." />
          ) : filteredTournaments.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center text-sm text-slate-400">
              No se encontraron torneos con los filtros seleccionados.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredTournaments.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => loadParticipants(t)}
                  className="glass-card flex items-center justify-between gap-4 rounded-2xl p-5 text-left transition hover:border-blue-500/40 hover:bg-slate-900/80"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-white">{t.nombre}</h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatDateOnly(getTournamentDate(t))}
                      {t.challonge?.slug ? ' · Challonge vinculado' : ''}
                      {t.resultadosSincronizados ? ' · Sincronizado ✓' : ''}
                    </p>
                  </div>
                  <StatusBadge status={t.estado} />
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Selected Tournament Participants & Results View */
        <div className="space-y-5">
          <div className="glass-card flex flex-col justify-between gap-4 rounded-2xl border-blue-500/20 bg-gradient-to-r from-blue-950/40 to-violet-950/30 p-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold text-white">{selectedTournament.nombre}</h2>
                <StatusBadge status={selectedTournament.estado} />
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {participants.length} participantes inscritos
                {selectedTournament.resultadosSincronizados && ' · Resultados sincronizados con Challonge'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedTournament(null)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver
              </button>

              {selectedTournament.estado === 'Finalizado' && selectedTournament.challonge?.slug && (
                <button
                  type="button"
                  disabled={Boolean(selectedTournament.resultadosSincronizados)}
                  onClick={() => setSyncModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" />
                  {selectedTournament.resultadosSincronizados
                    ? 'Ya sincronizado'
                    : 'Sincronizar Challonge'}
                </button>
              )}
            </div>
          </div>

          {/* Search participant */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchParticipant}
              onChange={(e) => setSearchParticipant(e.target.value)}
              placeholder="Buscar participante por nombre, juego o Discord..."
              className="w-full rounded-xl border border-white/10 bg-[#111827] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500"
            />
          </div>

          {/* Participants table */}
          <div className="glass-card overflow-hidden rounded-2xl">
            {loadingParticipants ? (
              <Spinner label="Cargando participantes..." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-slate-900/50 text-xs tracking-wider text-slate-400 uppercase">
                      <th className="px-5 py-3.5 font-semibold">Participante</th>
                      <th className="px-5 py-3.5 font-semibold">Juego / Discord</th>
                      <th className="px-5 py-3.5 font-semibold">Puntos</th>
                      <th className="px-5 py-3.5 font-semibold">Posición</th>
                      <th className="px-5 py-3.5 font-semibold">G / P</th>
                      <th className="px-5 py-3.5 font-semibold">Check-in</th>
                      <th className="px-5 py-3.5 text-right font-semibold">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredParticipants.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                          No hay participantes inscritos.
                        </td>
                      </tr>
                    ) : (
                      filteredParticipants.map((p) => (
                        <tr key={p.id} className="transition hover:bg-white/[0.02]">
                          <td className="px-5 py-3.5 font-semibold text-white">{p.userName}</td>
                          <td className="px-5 py-3.5 text-xs">
                            <p className="text-slate-200">{p.gameUsername}</p>
                            <p className="text-slate-500">{p.discordUsername}</p>
                          </td>
                          <td className="px-5 py-3.5 font-bold text-blue-300">{p.puntos}</td>
                          <td className="px-5 py-3.5 text-xs font-semibold text-amber-300">
                            {formatPositionLabel(p.posicion)}
                          </td>
                          <td className="px-5 py-3.5 text-xs">
                            <span className="text-emerald-400">{p.victorias || 0}G</span> /{' '}
                            <span className="text-red-400">{p.derrotas || 0}P</span>
                          </td>
                          <td className="px-5 py-3.5">
                            {p.asistenciaConfirmada ? (
                              <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                                <CheckCircle2 className="h-4 w-4" /> Sí
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                                <XCircle className="h-4 w-4" /> No
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() => setPairingPlayer(p)}
                                title="Emparejamientos"
                                className="rounded-lg border border-violet-500/30 bg-violet-500/15 p-2 text-violet-300 hover:bg-violet-500/25"
                              >
                                <Swords className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditResult(p)}
                                title="Editar resultado"
                                className="rounded-lg border border-blue-500/30 bg-blue-500/15 p-2 text-blue-300 hover:bg-blue-500/25"
                              >
                                <Edit3 className="h-4 w-4" />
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
        </div>
      )}

      {/* Edit Result Modal */}
      <Modal
        open={editTarget !== null}
        onClose={() => setEditTarget(null)}
        title="Editar Resultado"
        subtitle={editTarget?.userName}
        size="sm"
      >
        <form onSubmit={handleSaveResult} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Puntos</label>
              <input
                type="number"
                min={0}
                value={editPuntos}
                onChange={(e) => setEditPuntos(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Posición</label>
              <input
                type="text"
                value={editPosicion}
                onChange={(e) => setEditPosicion(e.target.value)}
                placeholder="1, 2, 3, descalificado..."
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Ganadas</label>
              <input
                type="number"
                min={0}
                value={editVictorias}
                onChange={(e) => setEditVictorias(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Perdidas</label>
              <input
                type="number"
                min={0}
                value={editDerrotas}
                onChange={(e) => setEditDerrotas(Number(e.target.value))}
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={editCheckIn}
              onChange={(e) => setEditCheckIn(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-emerald-500"
            />
            Asistencia confirmada (Check-in)
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={syncPointsToProfile}
              onChange={(e) => setSyncPointsToProfile(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-500"
            />
            Aplicar diferencia de puntos al ranking global del jugador
          </label>

          <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
            >
              {savingEdit ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Match Pairings Modal */}
      <Modal
        open={pairingPlayer !== null}
        onClose={() => setPairingPlayer(null)}
        title="Emparejamientos"
        subtitle={pairingPlayer ? `${pairingPlayer.userName} (${pairingPlayer.gameUsername})` : ''}
        size="lg"
      >
        {pairingPlayer && (
          <div className="space-y-5">
            <form
              onSubmit={handleAddPairing}
              className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-slate-900/70 p-4 sm:grid-cols-4"
            >
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-slate-400">Rival</label>
                <select
                  required
                  value={opponentId}
                  onChange={(e) => setOpponentId(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white"
                >
                  <option value="">Seleccionar oponente...</option>
                  {participants
                    .filter((p) => p.id !== pairingPlayer.id)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.userName} ({p.gameUsername})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Puntos Propios</label>
                <input
                  type="number"
                  min={0}
                  value={scoreSelf}
                  onChange={(e) => setScoreSelf(Number(e.target.value))}
                  className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Puntos Rival</label>
                <input
                  type="number"
                  min={0}
                  value={scoreOpponent}
                  onChange={(e) => setScoreOpponent(Number(e.target.value))}
                  className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="sm:col-span-4 flex justify-end">
                <button
                  type="submit"
                  disabled={savingPairing || !opponentId}
                  className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
                >
                  {savingPairing ? 'Registrando...' : 'Registrar Partida'}
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {(pairingPlayer.emparejamientos || []).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No hay emparejamientos registrados para este jugador.
                </p>
              ) : (
                (pairingPlayer.emparejamientos || []).map((match, idx) => (
                  <div
                    key={`${match.contrarioId}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-4 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">
                        vs {match.contrario}{' '}
                        <span className="text-slate-400">
                          ({match.puntosPropio} - {match.puntosContrario})
                        </span>
                      </p>
                      <p
                        className={`mt-0.5 font-semibold ${
                          match.resultado === 'ganó'
                            ? 'text-emerald-400'
                            : match.resultado === 'perdió'
                              ? 'text-red-400'
                              : 'text-amber-400'
                        }`}
                      >
                        Resultado: {match.resultado}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePairing(idx)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/20 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Challonge Sync Modal */}
      <Modal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        title="Sincronizar con Challonge"
        size="sm"
      >
        <p className="text-sm text-slate-300">
          Se invocará la Cloud Function <code>syncChallongeTournament</code> para importar las
          posiciones finales desde Challonge y asignar los puntos configurados en el torneo.
        </p>
        <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          Esta operación solo puede ejecutarse una vez por torneo para evitar duplicación de puntos.
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setSyncModalOpen(false)}
            className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={syncingChallonge}
            onClick={handleRunChallongeSync}
            className="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
          >
            {syncingChallonge ? 'Sincronizando...' : 'Iniciar Sincronización'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
