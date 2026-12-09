import type { User } from 'firebase/auth';
import { updateProfile } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentReference,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { auth, db } from '@/config/firebase';
import { ADMIN_UIDS } from '@/config/constants';
import type { DiscordInfo, TetrioGameAccount, UserProfile } from '@/types/user';
import type { Tournament, TournamentRegistration } from '@/types/tournament';
import { resolveDisplayName } from '@/utils/format';
import { getTournamentDate } from '@/utils/date';

const USERS_COLLECTION = 'usuarios';

function mapUserDoc(snap: DocumentSnapshot): UserProfile {
  const data = snap.data() || {};
  return {
    docId: snap.id,
    uid: (data.uid as string) || snap.id,
    email: (data.email as string) || '',
    nombre: resolveDisplayName({
      nombre: data.nombre as string | undefined,
      displayName: data.displayName as string | undefined,
      email: data.email as string | undefined,
    }),
    displayName: data.displayName as string | undefined,
    photoURL: (data.photoURL as string | null) ?? (data.photoData as string | null) ?? null,
    photoData: (data.photoData as string | null) ?? null,
    hasCustomPhoto: Boolean(data.hasCustomPhoto),
    photoCompressed: Boolean(data.photoCompressed),
    bannerId: data.bannerId === 'null' ? null : ((data.bannerId as string | null) ?? null),
    puntos: typeof data.puntos === 'number' ? data.puntos : 0,
    victorias: typeof data.victorias === 'number' ? data.victorias : 0,
    torneos: data.torneos as UserProfile['torneos'],
    torneosJugados: Array.isArray(data.torneosJugados) ? (data.torneosJugados as string[]) : [],
    badges:
      data.badges && typeof data.badges === 'object'
        ? (data.badges as UserProfile['badges'])
        : {},
    isHost: Boolean(data.isHost),
    discord: (data.discord as DiscordInfo | null) ?? null,
    gameAccounts: (data.gameAccounts as UserProfile['gameAccounts']) ?? {},
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
    ultimoLogin: data.ultimoLogin ?? null,
    fechaRegistro: data.fechaRegistro ?? data.createdAt ?? null,
  };
}

/**
 * Resolves a user's Firestore document reference, handling both:
 * 1) Canonical docs where document ID === auth UID
 * 2) Legacy docs created with `.add()` where `uid` is stored as a field
 * Prefers complete documents (having nombre/email/linked accounts) over partial ghost docs.
 */
export async function findUserDocRefAndSnap(
  uid: string,
): Promise<{ ref: DocumentReference; snap: DocumentSnapshot } | null> {
  const [directSnap, querySnap] = await Promise.all([
    getDoc(doc(db, USERS_COLLECTION, uid)),
    getDocs(query(collection(db, USERS_COLLECTION), where('uid', '==', uid), limit(5))),
  ]);

  const candidates: { ref: DocumentReference; snap: DocumentSnapshot }[] = [];
  if (directSnap.exists()) {
    candidates.push({ ref: directSnap.ref, snap: directSnap });
  }
  for (const d of querySnap.docs) {
    if (!candidates.some((c) => c.snap.id === d.id)) {
      candidates.push({ ref: d.ref, snap: d });
    }
  }

  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  candidates.sort((a, b) => {
    const score = (s: DocumentSnapshot) => {
      const data = s.data() || {};
      let pts = 0;
      if (data.nombre) pts += 50;
      if (data.email) pts += 50;
      if (data.discord) pts += 25;
      if (data.gameAccounts && Object.keys(data.gameAccounts as object).length > 0) pts += 25;
      if (typeof data.puntos === 'number') pts += data.puntos * 10;
      if (data.badges && typeof data.badges === 'object') pts += Object.keys(data.badges).length * 20;
      return pts;
    };
    return score(b.snap) - score(a.snap);
  });

  return candidates[0];
}

export async function getUserProfileByUid(uid: string): Promise<UserProfile | null> {
  const found = await findUserDocRefAndSnap(uid);
  return found ? mapUserDoc(found.snap) : null;
}

const ensureProfileLocks = new Map<string, Promise<UserProfile>>();

export async function ensureUserProfile(user: User, customName?: string): Promise<UserProfile> {
  const inflight = ensureProfileLocks.get(user.uid);
  if (inflight) return inflight;

  const task = (async () => {
    const existing = await findUserDocRefAndSnap(user.uid);

    if (!existing) {
      const userRef = doc(db, USERS_COLLECTION, user.uid);
      const initialData = {
        uid: user.uid,
        email: user.email || '',
        nombre: customName || user.displayName || user.email?.split('@')[0] || 'Usuario',
        photoURL: user.photoURL || null,
        puntos: 0,
        victorias: 0,
        torneos: [],
        badges: {},
        isHost: false,
        createdAt: serverTimestamp(),
        fechaRegistro: serverTimestamp(),
        updatedAt: serverTimestamp(),
        ultimoLogin: serverTimestamp(),
      };
      await setDoc(userRef, initialData);
      const createdSnap = await getDoc(userRef);
      return mapUserDoc(createdSnap);
    }

    const currentData = existing.snap.data() || {};
    const updates: Record<string, unknown> = {
      ultimoLogin: serverTimestamp(),
    };

    if (!currentData.nombre && (customName || user.displayName)) {
      updates.nombre = customName || user.displayName;
    }
    if (!currentData.photoURL && !currentData.photoData && user.photoURL) {
      updates.photoURL = user.photoURL;
    }
    if (!currentData.email && user.email) {
      updates.email = user.email;
    }

    try {
      await updateDoc(existing.ref, updates);
    } catch (error) {
      console.warn('No se pudo actualizar ultimoLogin en perfil:', error);
    }

    return mapUserDoc(existing.snap);
  })();

  ensureProfileLocks.set(user.uid, task);
  try {
    return await task;
  } finally {
    ensureProfileLocks.delete(user.uid);
  }
}

export async function checkIsAdminOrHost(uid: string): Promise<boolean> {
  if (ADMIN_UIDS.includes(uid)) return true;
  try {
    const profile = await getUserProfileByUid(uid);
    return Boolean(profile?.isHost);
  } catch {
    return false;
  }
}

export async function updateOwnProfile(
  uid: string,
  payload: {
    nombre: string;
    bannerId: string | null;
    compressedPhotoDataUrl?: string | null;
  },
): Promise<UserProfile> {
  const found = await findUserDocRefAndSnap(uid);
  const targetRef = found ? found.ref : doc(db, USERS_COLLECTION, uid);

  const updates: Record<string, unknown> = {
    nombre: payload.nombre.trim(),
    bannerId: payload.bannerId || null,
    updatedAt: serverTimestamp(),
  };

  if (payload.compressedPhotoDataUrl) {
    updates.photoURL = payload.compressedPhotoDataUrl;
    updates.photoData = payload.compressedPhotoDataUrl;
    updates.hasCustomPhoto = true;
    updates.photoCompressed = true;
  }

  if (found) {
    await updateDoc(targetRef, updates);
  } else {
    await setDoc(
      targetRef,
      {
        uid,
        email: auth.currentUser?.email || '',
        puntos: 0,
        victorias: 0,
        torneos: [],
        badges: {},
        createdAt: serverTimestamp(),
        ...updates,
      },
      { merge: true },
    );
  }

  if (auth.currentUser && auth.currentUser.uid === uid) {
    try {
      await updateProfile(auth.currentUser, { displayName: payload.nombre.trim() });
    } catch (error) {
      console.warn('No se pudo sincronizar displayName en Firebase Auth:', error);
    }
  }

  const updated = await getDoc(targetRef);
  return mapUserDoc(updated);
}

export async function saveDiscordLink(uid: string, discord: DiscordInfo): Promise<void> {
  const found = await findUserDocRefAndSnap(uid);
  if (!found) {
    throw new Error('Perfil de usuario no encontrado.');
  }

  await updateDoc(found.ref, {
    discord: {
      id: discord.id,
      username: discord.username,
      avatar: discord.avatar ?? null,
      discriminator: discord.discriminator ?? null,
      connectedAt: serverTimestamp(),
    },
    updatedAt: serverTimestamp(),
  });
}

export async function unlinkDiscordAccount(uid: string): Promise<void> {
  const found = await findUserDocRefAndSnap(uid);
  if (!found) {
    throw new Error('Perfil de usuario no encontrado.');
  }

  await updateDoc(found.ref, {
    discord: null,
    updatedAt: serverTimestamp(),
  });
}

export async function saveLinkedTetrioAccount(
  uid: string,
  account: TetrioGameAccount,
): Promise<void> {
  const found = await findUserDocRefAndSnap(uid);
  if (!found) {
    throw new Error('Perfil de usuario no encontrado.');
  }

  await updateDoc(found.ref, {
    'gameAccounts.tetrio': {
      ...account,
      gameId: 'tetrio',
      updatedAt: serverTimestamp(),
    },
    updatedAt: serverTimestamp(),
  });
}

export async function removeLinkedGameAccount(uid: string, gameId: string): Promise<void> {
  const found = await findUserDocRefAndSnap(uid);
  if (!found) {
    throw new Error('Perfil de usuario no encontrado.');
  }

  await updateDoc(found.ref, {
    [`gameAccounts.${gameId}`]: deleteField(),
    updatedAt: serverTimestamp(),
  });
}

export interface UserTournamentHistoryItem {
  tournament: Tournament;
  registration: TournamentRegistration;
}

export async function getUserTournamentHistory(uid: string): Promise<UserTournamentHistoryItem[]> {
  const torneosSnap = await getDocs(collection(db, 'torneos'));
  const checks = torneosSnap.docs.map(async (torneoDoc) => {
    const regSnap = await getDoc(doc(db, 'torneos', torneoDoc.id, 'inscripciones', uid));
    if (!regSnap.exists()) return null;

    const regData = regSnap.data() as Omit<TournamentRegistration, 'id'>;
    if (regData.estado !== 'inscrito' || !regData.asistenciaConfirmada) return null;

    const tournament = { id: torneoDoc.id, ...torneoDoc.data() } as Tournament;
    const registration = { id: regSnap.id, ...regData } as TournamentRegistration;
    return { tournament, registration };
  });

  const results = (await Promise.all(checks)).filter(
    (item): item is UserTournamentHistoryItem => item !== null,
  );

  return results.sort((a, b) => {
    const timeA = getTournamentDate(a.tournament)?.getTime() ?? 0;
    const timeB = getTournamentDate(b.tournament)?.getTime() ?? 0;
    return timeB - timeA;
  });
}

export async function computeUserGlobalRank(uid: string, points: number): Promise<number | null> {
  if (!points || points <= 0) return null;
  const usersSnap = await getDocs(collection(db, USERS_COLLECTION));
  const byUid = new Map<string, number>();

  for (const d of usersSnap.docs) {
    const data = d.data();
    if (data.isBot === true) continue;
    if (!data.nombre && !data.displayName && !data.email) continue;
    const key = (typeof data.uid === 'string' && data.uid.trim()) || d.id;
    const pts = typeof data.puntos === 'number' ? data.puntos : 0;
    const prev = byUid.get(key);
    if (prev === undefined || pts > prev) {
      byUid.set(key, pts);
    }
  }

  const sorted = Array.from(byUid.entries())
    .map(([u, pts]) => ({ uid: u, puntos: pts }))
    .sort((a, b) => b.puntos - a.puntos);

  const index = sorted.findIndex((u) => u.uid === uid);
  return index >= 0 ? index + 1 : null;
}

export async function getAllUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(db, USERS_COLLECTION));
  const byUid = new Map<string, UserProfile>();

  for (const d of snap.docs) {
    const data = d.data();
    if (data.isBot === true) continue;
    if (!data.nombre && !data.displayName && !data.email) continue;
    const profile = mapUserDoc(d);
    const existing = byUid.get(profile.uid);
    if (!existing || profile.puntos > existing.puntos) {
      byUid.set(profile.uid, profile);
    }
  }

  return Array.from(byUid.values());
}

export async function updateUserHostRole(docId: string, isHost: boolean): Promise<void> {
  await updateDoc(doc(db, USERS_COLLECTION, docId), {
    isHost,
    updatedAt: serverTimestamp(),
  });
}

export async function setUserPoints(docId: string, newPoints: number): Promise<void> {
  await updateDoc(doc(db, USERS_COLLECTION, docId), {
    puntos: Math.max(0, Math.round(newPoints)),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteUserDocument(docId: string): Promise<void> {
  await deleteDoc(doc(db, USERS_COLLECTION, docId));
}
