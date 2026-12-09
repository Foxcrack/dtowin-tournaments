import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '@/config/firebase';
import type { MatchPairing, TournamentRegistration } from '@/types/tournament';
import { findUserDocRefAndSnap } from '@/services/userService';

export async function getTournamentParticipants(
  torneoId: string,
): Promise<TournamentRegistration[]> {
  const q = query(
    collection(db, 'torneos', torneoId, 'inscripciones'),
    where('estado', '==', 'inscrito'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      userId: (data.userId as string) || d.id,
      userEmail: (data.userEmail as string) || '',
      userName: (data.userName as string) || 'Jugador',
      userPhoto: (data.userPhoto as string) || '',
      juego: (data.juego as string) || 'general',
      gameUsername: (data.gameUsername as string) || '',
      discordUsername: (data.discordUsername as string) || '',
      gameRank: (data.gameRank as string | null) ?? null,
      gameRankIconUrl: (data.gameRankIconUrl as string | null) ?? null,
      gameTr: typeof data.gameTr === 'number' ? data.gameTr : null,
      torneoId,
      estado: 'inscrito',
      asistenciaConfirmada: Boolean(data.asistenciaConfirmada),
      puntos: typeof data.puntos === 'number' ? data.puntos : 0,
      posicion: (data.posicion as number | string | null) ?? null,
      victorias: typeof data.victorias === 'number' ? data.victorias : 0,
      derrotas: typeof data.derrotas === 'number' ? data.derrotas : 0,
      emparejamientos: Array.isArray(data.emparejamientos)
        ? (data.emparejamientos as MatchPairing[])
        : [],
      challongeSync: Boolean(data.challongeSync),
      fechaInscripcion: data.fechaInscripcion ?? null,
      fechaConfirmacion: data.fechaConfirmacion ?? null,
      createdAt: data.createdAt ?? null,
      updatedAt: data.updatedAt ?? null,
    };
  });
}

export async function updateParticipantResult(params: {
  torneoId: string;
  participantId: string;
  puntos: number;
  posicion: string | number | null;
  victorias: number;
  derrotas: number;
  asistenciaConfirmada: boolean;
  syncPointsDeltaToUser?: boolean;
  previousPuntos?: number;
}): Promise<void> {
  const regRef = doc(db, 'torneos', params.torneoId, 'inscripciones', params.participantId);
  await updateDoc(regRef, {
    puntos: params.puntos,
    posicion: params.posicion === '' ? null : params.posicion,
    victorias: params.victorias,
    derrotas: params.derrotas,
    asistenciaConfirmada: params.asistenciaConfirmada,
    updatedAt: serverTimestamp(),
  });

  if (params.syncPointsDeltaToUser) {
    const delta = params.puntos - (params.previousPuntos ?? 0);
    if (delta !== 0) {
      const userFound = await findUserDocRefAndSnap(params.participantId);
      if (userFound) {
        await updateDoc(userFound.ref, {
          puntos: increment(delta),
          updatedAt: serverTimestamp(),
        });
      }
    }
  }
}

export async function addMatchPairing(params: {
  torneoId: string;
  playerA: TournamentRegistration;
  playerB: TournamentRegistration;
  scoreA: number;
  scoreB: number;
}): Promise<void> {
  const { torneoId, playerA, playerB, scoreA, scoreB } = params;
  const nowIso = new Date().toISOString();

  const resultA: MatchPairing['resultado'] =
    scoreA > scoreB ? 'ganó' : scoreA < scoreB ? 'perdió' : 'empate';
  const resultB: MatchPairing['resultado'] =
    scoreB > scoreA ? 'ganó' : scoreB < scoreA ? 'perdió' : 'empate';

  const pairingForA: MatchPairing = {
    contrarioId: playerB.id,
    contrario: playerB.userName,
    contrarioGameUsername: playerB.gameUsername,
    puntosPropio: scoreA,
    puntosContrario: scoreB,
    resultado: resultA,
    fecha: nowIso,
  };

  const pairingForB: MatchPairing = {
    contrarioId: playerA.id,
    contrario: playerA.userName,
    contrarioGameUsername: playerA.gameUsername,
    puntosPropio: scoreB,
    puntosContrario: scoreA,
    resultado: resultB,
    fecha: nowIso,
  };

  const refA = doc(db, 'torneos', torneoId, 'inscripciones', playerA.id);
  const refB = doc(db, 'torneos', torneoId, 'inscripciones', playerB.id);
  const [snapA, snapB] = await Promise.all([getDoc(refA), getDoc(refB)]);

  const existingA = Array.isArray(snapA.data()?.emparejamientos)
    ? (snapA.data()?.emparejamientos as MatchPairing[])
    : [];
  const existingB = Array.isArray(snapB.data()?.emparejamientos)
    ? (snapB.data()?.emparejamientos as MatchPairing[])
    : [];

  const batch = writeBatch(db);
  batch.update(refA, {
    emparejamientos: [...existingA, pairingForA],
    victorias: (playerA.victorias || 0) + (resultA === 'ganó' ? 1 : 0),
    derrotas: (playerA.derrotas || 0) + (resultA === 'perdió' ? 1 : 0),
    updatedAt: serverTimestamp(),
  });
  batch.update(refB, {
    emparejamientos: [...existingB, pairingForB],
    victorias: (playerB.victorias || 0) + (resultB === 'ganó' ? 1 : 0),
    derrotas: (playerB.derrotas || 0) + (resultB === 'perdió' ? 1 : 0),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
}

export async function removeMatchPairing(
  torneoId: string,
  participantId: string,
  matchIndex: number,
): Promise<void> {
  const ref = doc(db, 'torneos', torneoId, 'inscripciones', participantId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;

  const existing = Array.isArray(snap.data().emparejamientos)
    ? (snap.data().emparejamientos as MatchPairing[])
    : [];
  const next = existing.filter((_, idx) => idx !== matchIndex);

  await updateDoc(ref, {
    emparejamientos: next,
    updatedAt: serverTimestamp(),
  });
}

export async function syncTournamentWithChallonge(
  torneoId: string,
  alreadySynced: boolean,
): Promise<{ processed: number }> {
  if (alreadySynced) {
    throw new Error(
      'Este torneo ya fue sincronizado previamente con Challonge. Para evitar duplicar puntos, edita los resultados manualmente.',
    );
  }

  const callable = httpsCallable<
    { torneoId: string },
    { success: boolean; procesados?: number; error?: string }
  >(functions, 'syncChallongeTournament');

  const response = await callable({ torneoId });
  if (!response.data.success) {
    throw new Error(response.data.error || 'No se pudo sincronizar con Challonge.');
  }

  return { processed: response.data.procesados ?? 0 };
}
