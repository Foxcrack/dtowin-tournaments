import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { deleteObject, ref as storageRef } from 'firebase/storage';
import { db, storage } from '@/config/firebase';
import type { Badge, TournamentBadge, TournamentBadgePosition } from '@/types/badge';
import { toDate } from '@/utils/date';

const BADGES_COLLECTION = 'badges';
const TOURNAMENT_BADGES_COLLECTION = 'tournament_badges';
const USER_BADGES_COLLECTION = 'user_badges';

function mapBadgeDoc(snap: DocumentSnapshot): Badge {
  const data = snap.data() || {};
  return {
    id: snap.id,
    nombre: (data.nombre as string) || 'Badge',
    descripcion: (data.descripcion as string) || '',
    color: (data.color as string) || '#ff6b1a',
    icono: (data.icono as string) || 'trophy',
    imageUrl: (data.imageUrl as string | null) ?? null,
    imageData: (data.imageData as string | null) ?? null,
    visible: data.visible !== false,
    createdBy: data.createdBy as string | undefined,
    createdAt: data.createdAt ?? null,
    updatedBy: data.updatedBy as string | undefined,
    updatedAt: data.updatedAt ?? null,
  };
}

export function getBadgeImageSrc(badge?: Partial<Badge> | null): string | null {
  if (!badge) return null;
  return badge.imageData || badge.imageUrl || null;
}

export async function getAllBadges(): Promise<Badge[]> {
  const snap = await getDocs(collection(db, BADGES_COLLECTION));
  return snap.docs.map(mapBadgeDoc).sort((a, b) => {
    const tA = toDate(a.createdAt)?.getTime() ?? 0;
    const tB = toDate(b.createdAt)?.getTime() ?? 0;
    return tB - tA;
  });
}

export async function getBadgesByIds(badgeIds: string[]): Promise<Badge[]> {
  if (badgeIds.length === 0) return [];
  const snaps = await Promise.all(badgeIds.map((id) => getDoc(doc(db, BADGES_COLLECTION, id))));
  return snaps.filter((s) => s.exists()).map(mapBadgeDoc);
}

export async function createBadge(
  input: {
    nombre: string;
    descripcion: string;
    color: string;
    icono: string;
    imageData?: string | null;
  },
  userId: string,
): Promise<string> {
  const docRef = await addDoc(collection(db, BADGES_COLLECTION), {
    nombre: input.nombre.trim(),
    descripcion: input.descripcion.trim(),
    color: input.color || '#ff6b1a',
    icono: input.icono || 'trophy',
    imageData: input.imageData || null,
    imageUrl: null,
    createdBy: userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateBadge(
  badgeId: string,
  input: {
    nombre: string;
    descripcion: string;
    color: string;
    icono: string;
    imageData?: string | null;
    clearImage?: boolean;
  },
  userId: string,
): Promise<void> {
  const updates: Record<string, unknown> = {
    nombre: input.nombre.trim(),
    descripcion: input.descripcion.trim(),
    color: input.color || '#ff6b1a',
    icono: input.icono || 'trophy',
    updatedBy: userId,
    updatedAt: serverTimestamp(),
  };

  if (input.clearImage) {
    updates.imageData = null;
    updates.imageUrl = null;
  } else if (input.imageData) {
    // Clear legacy imageUrl so the newly uploaded imageData always takes precedence
    updates.imageData = input.imageData;
    updates.imageUrl = null;
  }

  await updateDoc(doc(db, BADGES_COLLECTION, badgeId), updates);
}

export async function deleteBadge(badgeId: string): Promise<void> {
  const badgeRef = doc(db, BADGES_COLLECTION, badgeId);
  const badgeSnap = await getDoc(badgeRef);

  if (badgeSnap.exists()) {
    const data = badgeSnap.data();
    if (typeof data.imageUrl === 'string' && data.imageUrl.startsWith('http')) {
      try {
        await deleteObject(storageRef(storage, data.imageUrl));
      } catch {
        // Ignore storage cleanup errors if image was external or already deleted
      }
    }
  }

  await deleteDoc(badgeRef);

  // Cascade cleanup for tournament_badges and user_badges
  const [tbSnap, ubSnap] = await Promise.all([
    getDocs(query(collection(db, TOURNAMENT_BADGES_COLLECTION), where('badgeId', '==', badgeId))),
    getDocs(query(collection(db, USER_BADGES_COLLECTION), where('badgeId', '==', badgeId))),
  ]);

  await Promise.all([
    ...tbSnap.docs.map((d) => deleteDoc(d.ref)),
    ...ubSnap.docs.map((d) => deleteDoc(d.ref)),
  ]);
}

export async function assignBadgeToUser(
  userDocId: string,
  badgeId: string,
  awardedByUid: string,
  reason?: string,
): Promise<void> {
  const badgePayload: Record<string, unknown> = {
    dateAwarded: serverTimestamp(),
    awardedBy: awardedByUid,
  };
  if (reason && reason.trim()) {
    badgePayload.reason = reason.trim();
  }

  await updateDoc(doc(db, 'usuarios', userDocId), {
    [`badges.${badgeId}`]: badgePayload,
    updatedAt: serverTimestamp(),
  });
}

export async function removeBadgeFromUser(userDocId: string, badgeId: string): Promise<void> {
  await updateDoc(doc(db, 'usuarios', userDocId), {
    [`badges.${badgeId}`]: deleteField(),
    updatedAt: serverTimestamp(),
  });
}

export async function getTournamentBadges(tournamentId: string): Promise<TournamentBadge[]> {
  const snap = await getDocs(
    query(collection(db, TOURNAMENT_BADGES_COLLECTION), where('tournamentId', '==', tournamentId)),
  );
  return snap.docs.map((d) => ({
    id: d.id,
    tournamentId: d.data().tournamentId as string,
    badgeId: d.data().badgeId as string,
    position: d.data().position as TournamentBadgePosition,
    createdBy: d.data().createdBy as string | undefined,
    createdAt: d.data().createdAt ?? null,
  }));
}

export async function saveTournamentBadges(
  tournamentId: string,
  badges: Record<TournamentBadgePosition, string>,
  userId: string,
): Promise<void> {
  const existing = await getDocs(
    query(collection(db, TOURNAMENT_BADGES_COLLECTION), where('tournamentId', '==', tournamentId)),
  );
  await Promise.all(existing.docs.map((d) => deleteDoc(d.ref)));

  const positions: TournamentBadgePosition[] = ['first', 'second', 'top3', 'all'];
  const writes = positions
    .filter((pos) => Boolean(badges[pos]))
    .map((pos) =>
      addDoc(collection(db, TOURNAMENT_BADGES_COLLECTION), {
        tournamentId,
        badgeId: badges[pos],
        position: pos,
        createdBy: userId,
        createdAt: serverTimestamp(),
      }),
    );

  await Promise.all(writes);
}
