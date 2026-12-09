import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { FIREBASE_FUNCTIONS_BASE_URL } from '@/config/constants';
import type {
  Tournament,
  TournamentFormInput,
  TournamentRegistration,
  TournamentStatus,
} from '@/types/tournament';
import type { TetrioGameAccount } from '@/types/user';
import {
  compareTetrioRanks,
  formatTetrioRank,
  getTetrioRankIconUrl,
  lookupTetrioAccount,
} from '@/services/tetrioService';
import { findUserDocRefAndSnap, saveLinkedTetrioAccount } from '@/services/userService';
import { saveTournamentBadges } from '@/services/badgeService';
import { getTournamentDate, getUserTimeZone } from '@/utils/date';
import { extractChallongeSlug, normalizeExternalUrl } from '@/utils/format';

const TORNEOS_COLLECTION = 'torneos';

function mapTournamentDoc(snap: DocumentSnapshot): Tournament {
  const data = snap.data() || {};
  return {
    id: snap.id,
    nombre: (data.nombre as string) || 'Torneo sin nombre',
    descripcion: (data.descripcion as string) || '',
    juego: (data.juego as string) || 'general',
    rankCap: (data.rankCap as string | null) ?? null,
    estado: ((data.estado as TournamentStatus) || 'Próximamente'),
    visible: data.visible !== false,
    fechaHora: data.fechaHora ?? null,
    fecha: data.fecha ?? null,
    hora: (data.hora as string | null) ?? null,
    capacidad: typeof data.capacidad === 'number' ? data.capacidad : null,
    bannerId: (data.bannerId as string | null) ?? null,
    banner: (data.banner as string | null) ?? null,
    bracketsLink: (data.bracketsLink as string) || '',
    twitchLink: (data.twitchLink as string) || '',
    discordLink: (data.discordLink as string) || '',
    puntosPosicion: data.puntosPosicion as Tournament['puntosPosicion'],
    challonge: (data.challonge as Tournament['challonge']) ?? null,
    linkedToChallonge: Boolean(data.linkedToChallonge || data.challonge?.slug),
    resultadosSincronizados: Boolean(data.resultadosSincronizados),
    fechaSincronizacion: data.fechaSincronizacion ?? null,
    participants: Array.isArray(data.participants) ? (data.participants as string[]) : [],
    timeZoneCreador: data.timeZoneCreador as string | undefined,
    createdBy: data.createdBy as string | undefined,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

function mapRegistrationDoc(snap: DocumentSnapshot): TournamentRegistration {
  const data = snap.data() || {};
  return {
    id: snap.id,
    userId: (data.userId as string) || snap.id,
    userEmail: (data.userEmail as string) || '',
    userName: (data.userName as string) || 'Jugador',
    userPhoto: (data.userPhoto as string) || '',
    juego: (data.juego as string) || 'general',
    gameUsername: (data.gameUsername as string) || '',
    discordUsername: (data.discordUsername as string) || '',
    gameRank: (data.gameRank as string | null) ?? null,
    gameRankIconUrl: (data.gameRankIconUrl as string | null) ?? null,
    gameTr: typeof data.gameTr === 'number' ? data.gameTr : null,
    torneoId: (data.torneoId as string) || '',
    estado: data.estado === 'desinscrito' ? 'desinscrito' : 'inscrito',
    asistenciaConfirmada: Boolean(data.asistenciaConfirmada),
    puntos: typeof data.puntos === 'number' ? data.puntos : 0,
    posicion: (data.posicion as number | string | null) ?? null,
    victorias: typeof data.victorias === 'number' ? data.victorias : 0,
    derrotas: typeof data.derrotas === 'number' ? data.derrotas : 0,
    emparejamientos: Array.isArray(data.emparejamientos) ? data.emparejamientos : [],
    challongeSync: Boolean(data.challongeSync),
    fechaInscripcion: data.fechaInscripcion ?? null,
    fechaConfirmacion: data.fechaConfirmacion ?? null,
    fechaDesinscripcion: data.fechaDesinscripcion ?? null,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

export function subscribeToTournaments(
  onData: (tournaments: Tournament[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, TORNEOS_COLLECTION),
    (snapshot) => {
      const items = snapshot.docs
        .map(mapTournamentDoc)
        .sort((a, b) => {
          const tA = getTournamentDate(a)?.getTime() ?? 0;
          const tB = getTournamentDate(b)?.getTime() ?? 0;
          return tA - tB;
        });
      onData(items);
    },
    (error) => {
      console.error('Error en listener de torneos:', error);
      onError?.(error);
    },
  );
}

export function subscribeToTournamentRegistrations(
  torneoId: string,
  onData: (registrations: TournamentRegistration[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, TORNEOS_COLLECTION, torneoId, 'inscripciones'),
    where('estado', '==', 'inscrito'),
  );
  return onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map(mapRegistrationDoc);
    onData(items);
  });
}

export async function getAllTournaments(): Promise<Tournament[]> {
  const snap = await getDocs(collection(db, TORNEOS_COLLECTION));
  return snap.docs
    .map(mapTournamentDoc)
    .sort((a, b) => {
      const tA = getTournamentDate(a)?.getTime() ?? 0;
      const tB = getTournamentDate(b)?.getTime() ?? 0;
      return tB - tA;
    });
}

export async function getTournamentById(torneoId: string): Promise<Tournament | null> {
  const snap = await getDoc(doc(db, TORNEOS_COLLECTION, torneoId));
  return snap.exists() ? mapTournamentDoc(snap) : null;
}

export async function getTournamentRegistrationsCount(torneoId: string): Promise<number> {
  try {
    const q = query(
      collection(db, TORNEOS_COLLECTION, torneoId, 'inscripciones'),
      where('estado', '==', 'inscrito'),
    );
    const countSnap = await getCountFromServer(q);
    return countSnap.data().count;
  } catch {
    return 0;
  }
}

export async function getPlatformStats(): Promise<{ activeTournaments: number; totalPlayers: number }> {
  const [torneosCount, usuariosCount] = await Promise.all([
    getCountFromServer(query(collection(db, TORNEOS_COLLECTION), where('estado', '!=', 'Finalizado'))),
    getCountFromServer(collection(db, 'usuarios')),
  ]);
  return {
    activeTournaments: torneosCount.data().count,
    totalPlayers: usuariosCount.data().count,
  };
}

export async function registerForTournament(params: {
  tournament: Tournament;
  userId: string;
  userEmail: string;
  userName: string;
  userPhoto?: string | null;
  gameUsername: string;
  discordUsername: string;
  existingTetrioAccount?: TetrioGameAccount | null;
}): Promise<void> {
  const { tournament, userId, userEmail, userName, userPhoto } = params;
  const gameUsername = params.gameUsername.trim();
  const discordUsername = params.discordUsername.trim();

  if (!gameUsername) {
    throw new Error('Debes ingresar tu nombre de usuario en el juego.');
  }
  if (discordUsername.length < 2 || discordUsername.length > 50) {
    throw new Error('Debes ingresar un usuario de Discord válido (2-50 caracteres).');
  }

  // Check duplicate registration
  const regRef = doc(db, TORNEOS_COLLECTION, tournament.id, 'inscripciones', userId);
  const existingReg = await getDoc(regRef);
  if (existingReg.exists() && existingReg.data().estado === 'inscrito') {
    throw new Error('Ya estás inscrito en este torneo.');
  }

  // Check capacity if configured
  if (tournament.capacidad && tournament.capacidad > 0) {
    const currentCount = await getTournamentRegistrationsCount(tournament.id);
    if (currentCount >= tournament.capacidad) {
      throw new Error('Este torneo ha alcanzado su capacidad máxima.');
    }
  }

  let tetrioAccount: TetrioGameAccount | null = null;
  let gameRank: string | null = null;
  let gameRankIconUrl: string | null = null;
  let gameTr: number | null = null;

  if (tournament.juego === 'tetrio') {
    const canReuse =
      params.existingTetrioAccount &&
      params.existingTetrioAccount.username.toLowerCase() === gameUsername.toLowerCase() &&
      params.existingTetrioAccount.rank;

    if (canReuse && params.existingTetrioAccount) {
      tetrioAccount = params.existingTetrioAccount;
    } else {
      try {
        tetrioAccount = await lookupTetrioAccount(gameUsername);
      } catch (err) {
        if (tournament.rankCap) {
          throw new Error(
            err instanceof Error
              ? `No se pudo verificar tu rango en TETR.IO: ${err.message}`
              : 'No se pudo verificar tu cuenta de TETR.IO para validar el rank cap.',
          );
        }
      }
    }

    if (tetrioAccount) {
      gameRank = tetrioAccount.rank;
      gameRankIconUrl = getTetrioRankIconUrl(tetrioAccount.rank);
      gameTr = typeof tetrioAccount.tr === 'number' ? tetrioAccount.tr : null;
    }

    if (tournament.rankCap) {
      if (!gameRank) {
        throw new Error('Este torneo requiere verificar tu rango de TETR.IO para inscribirte.');
      }
      if (compareTetrioRanks(gameRank, tournament.rankCap) > 0) {
        throw new Error(
          `Tu rango (${formatTetrioRank(gameRank)}) supera el límite permitido (${formatTetrioRank(tournament.rankCap)}) para este torneo.`,
        );
      }
    }
  }

  const now = new Date();
  await setDoc(regRef, {
    userId,
    userEmail,
    userName,
    userPhoto: userPhoto || '',
    juego: tournament.juego || 'general',
    gameUsername: tetrioAccount?.username || gameUsername,
    discordUsername,
    gameRank,
    gameRankIconUrl,
    gameTr,
    torneoId: tournament.id,
    fechaInscripcion: now,
    estado: 'inscrito',
    puntos: 0,
    asistenciaConfirmada: false,
    createdAt: now,
    updatedAt: now,
  });

  if (tournament.juego === 'tetrio' && tetrioAccount) {
    try {
      await saveLinkedTetrioAccount(userId, {
        ...tetrioAccount,
        linkedFrom: params.existingTetrioAccount?.linkedFrom || 'tournament_registration',
      });
    } catch (error) {
      console.warn('No se pudo persistir la cuenta de TETR.IO en el perfil:', error);
    }
  }
}

export async function unregisterFromTournament(torneoId: string, userId: string): Promise<void> {
  const regRef = doc(db, TORNEOS_COLLECTION, torneoId, 'inscripciones', userId);
  const now = new Date();
  await updateDoc(regRef, {
    estado: 'desinscrito',
    asistenciaConfirmada: false,
    fechaDesinscripcion: now,
    updatedAt: now,
  });
}

async function notifyChallongeCloudFunction(
  endpoint: 'addChallongeParticipant' | 'removeChallongeParticipant',
  torneoId: string,
  gameUsername: string,
): Promise<void> {
  try {
    await fetch(`${FIREBASE_FUNCTIONS_BASE_URL}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ torneoId, gameUsername }),
    });
  } catch (error) {
    console.warn(`Sincronización Challonge (${endpoint}) no disponible:`, error);
  }
}

export async function confirmTournamentCheckIn(
  tournament: Tournament,
  userId: string,
): Promise<void> {
  const regRef = doc(db, TORNEOS_COLLECTION, tournament.id, 'inscripciones', userId);
  const regSnap = await getDoc(regRef);
  if (!regSnap.exists()) {
    throw new Error('No estás inscrito en este torneo.');
  }

  const gameUsername = (regSnap.data().gameUsername as string) || '';
  const now = new Date();
  await updateDoc(regRef, {
    asistenciaConfirmada: true,
    fechaConfirmacion: now,
    updatedAt: now,
  });

  const userFound = await findUserDocRefAndSnap(userId);
  if (userFound) {
    try {
      await updateDoc(userFound.ref, {
        torneos: arrayUnion(tournament.nombre),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore if user doc has legacy object format for `torneos`
    }
  }

  if (tournament.challonge?.slug && gameUsername) {
    void notifyChallongeCloudFunction('addChallongeParticipant', tournament.id, gameUsername);
  }
}

export async function cancelTournamentCheckIn(
  tournament: Tournament,
  userId: string,
): Promise<void> {
  const regRef = doc(db, TORNEOS_COLLECTION, tournament.id, 'inscripciones', userId);
  const regSnap = await getDoc(regRef);
  const gameUsername = regSnap.exists() ? ((regSnap.data().gameUsername as string) || '') : '';

  await updateDoc(regRef, {
    asistenciaConfirmada: false,
    updatedAt: new Date(),
  });

  const userFound = await findUserDocRefAndSnap(userId);
  if (userFound) {
    try {
      await updateDoc(userFound.ref, {
        torneos: arrayRemove(tournament.nombre),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore legacy map format
    }
  }

  if (tournament.challonge?.slug && gameUsername) {
    void notifyChallongeCloudFunction('removeChallongeParticipant', tournament.id, gameUsername);
  }
}

export async function createTournament(input: TournamentFormInput, userId: string): Promise<string> {
  const fechaDate = input.fechaHoraLocal ? new Date(input.fechaHoraLocal) : new Date();
  const slug = extractChallongeSlug(input.challongeUrl);

  const challongeData = slug
    ? {
        url: input.challongeUrl.trim(),
        slug,
        username: input.challongeUsername.trim(),
        ...(input.challongeApiKey.trim() ? { apiKey: input.challongeApiKey.trim() } : {}),
        linkedAt: serverTimestamp(),
        status: 'linked',
      }
    : null;

  const docRef = await addDoc(collection(db, TORNEOS_COLLECTION), {
    nombre: input.nombre.trim(),
    descripcion: input.descripcion.trim(),
    juego: input.juego || 'tetrio',
    rankCap: input.juego === 'tetrio' && input.rankCap ? input.rankCap : null,
    fechaHora: fechaDate,
    fecha: fechaDate,
    capacidad: input.capacidad && input.capacidad > 0 ? input.capacidad : null,
    estado: input.estado,
    puntosPosicion: {
      1: Number(input.puntos1) || 0,
      2: Number(input.puntos2) || 0,
      3: Number(input.puntos3) || 0,
    },
    bannerId: input.bannerId || null,
    bracketsLink: normalizeExternalUrl(input.bracketsLink),
    twitchLink: normalizeExternalUrl(input.twitchLink, 'https://twitch.tv/'),
    discordLink: normalizeExternalUrl(input.discordLink, 'https://discord.gg/'),
    visible: input.visible,
    challonge: challongeData,
    linkedToChallonge: Boolean(challongeData),
    timeZoneCreador: getUserTimeZone(),
    participants: [],
    createdBy: userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await saveTournamentBadges(docRef.id, input.badges, userId);
  return docRef.id;
}

export async function updateTournament(
  torneoId: string,
  input: TournamentFormInput,
  userId: string,
  existingChallongeApiKey?: string,
): Promise<void> {
  const fechaDate = input.fechaHoraLocal ? new Date(input.fechaHoraLocal) : new Date();
  const slug = extractChallongeSlug(input.challongeUrl);
  const resolvedApiKey = input.challongeApiKey.trim() || existingChallongeApiKey || '';

  const challongeData = slug
    ? {
        url: input.challongeUrl.trim(),
        slug,
        username: input.challongeUsername.trim(),
        ...(resolvedApiKey ? { apiKey: resolvedApiKey } : {}),
        linkedAt: serverTimestamp(),
        status: 'linked',
      }
    : null;

  await updateDoc(doc(db, TORNEOS_COLLECTION, torneoId), {
    nombre: input.nombre.trim(),
    descripcion: input.descripcion.trim(),
    juego: input.juego || 'tetrio',
    rankCap: input.juego === 'tetrio' && input.rankCap ? input.rankCap : null,
    fechaHora: fechaDate,
    fecha: fechaDate,
    capacidad: input.capacidad && input.capacidad > 0 ? input.capacidad : null,
    estado: input.estado,
    puntosPosicion: {
      1: Number(input.puntos1) || 0,
      2: Number(input.puntos2) || 0,
      3: Number(input.puntos3) || 0,
    },
    bannerId: input.bannerId || null,
    bracketsLink: normalizeExternalUrl(input.bracketsLink),
    twitchLink: normalizeExternalUrl(input.twitchLink, 'https://twitch.tv/'),
    discordLink: normalizeExternalUrl(input.discordLink, 'https://discord.gg/'),
    visible: input.visible,
    challonge: challongeData,
    linkedToChallonge: Boolean(challongeData),
    updatedAt: serverTimestamp(),
  });

  await saveTournamentBadges(torneoId, input.badges, userId);
}

export async function updateTournamentStatus(
  torneoId: string,
  estado: TournamentStatus,
): Promise<void> {
  await updateDoc(doc(db, TORNEOS_COLLECTION, torneoId), {
    estado,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteTournament(torneoId: string): Promise<void> {
  // Delete associated tournament_badges
  const tbSnap = await getDocs(
    query(collection(db, 'tournament_badges'), where('tournamentId', '==', torneoId)),
  );
  await Promise.all(tbSnap.docs.map((d) => deleteDoc(d.ref)));

  // Delete subcollection inscripciones
  const regSnap = await getDocs(collection(db, TORNEOS_COLLECTION, torneoId, 'inscripciones'));
  await Promise.all(regSnap.docs.map((d) => deleteDoc(d.ref)));

  // Delete tournament document
  await deleteDoc(doc(db, TORNEOS_COLLECTION, torneoId));
}

export async function removeUserFromTournament(torneoId: string, userId: string): Promise<void> {
  const regRef = doc(db, TORNEOS_COLLECTION, torneoId, 'inscripciones', userId);
  const regSnap = await getDoc(regRef);
  if (regSnap.exists()) {
    await deleteDoc(regRef);
  }

  try {
    await updateDoc(doc(db, TORNEOS_COLLECTION, torneoId), {
      participants: arrayRemove(userId),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore if tournament lacks participants array
  }
}
