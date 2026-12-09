import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { getBannerImageMap } from '@/services/bannerService';
import type { LeaderboardEntry } from '@/types/user';
import { countUserBadges, resolveDisplayName } from '@/utils/format';
import { toDate } from '@/utils/date';

interface CandidateEntry {
  entry: LeaderboardEntry;
  completenessScore: number;
}

function isGhostOrBotUser(data: Record<string, unknown>): boolean {
  if (data.isBot === true) return true;
  const hasName =
    (typeof data.nombre === 'string' && data.nombre.trim().length > 0) ||
    (typeof data.displayName === 'string' && data.displayName.trim().length > 0);
  const hasEmail = typeof data.email === 'string' && data.email.trim().length > 0;
  return !hasName && !hasEmail;
}

function computeCompletenessScore(data: Record<string, unknown>, badgesCount: number): number {
  let score = 0;
  if (typeof data.puntos === 'number' && data.puntos > 0) score += 1000 + data.puntos;
  if (typeof data.nombre === 'string' && data.nombre.trim()) score += 50;
  if (typeof data.email === 'string' && data.email.trim()) score += 50;
  if (data.discord) score += 20;
  if (data.gameAccounts && Object.keys(data.gameAccounts as object).length > 0) score += 20;
  if (data.photoURL || data.photoData) score += 10;
  if (data.bannerId) score += 10;
  score += badgesCount * 15;
  return score;
}

export async function getLeaderboard(maxEntries?: number): Promise<LeaderboardEntry[]> {
  const [usersSnap, bannerMap] = await Promise.all([
    getDocs(query(collection(db, 'usuarios'), orderBy('puntos', 'desc'))),
    getBannerImageMap(),
  ]);

  const dedupedByUid = new Map<string, CandidateEntry>();

  for (const docSnap of usersSnap.docs) {
    const data = docSnap.data();
    if (isGhostOrBotUser(data)) continue;

    const uid = (typeof data.uid === 'string' && data.uid.trim()) || docSnap.id;
    const bannerId =
      typeof data.bannerId === 'string' && data.bannerId !== 'null' && data.bannerId !== ''
        ? data.bannerId
        : null;
    const badgesCount = countUserBadges(data.badges);
    const createdDate = toDate(data.createdAt);

    const entry: LeaderboardEntry = {
      uid,
      docId: docSnap.id,
      nombre: resolveDisplayName({
        nombre: data.nombre as string | undefined,
        displayName: data.displayName as string | undefined,
        email: data.email as string | undefined,
      }),
      photoURL: (data.photoURL as string | null) ?? (data.photoData as string | null) ?? null,
      puntos: typeof data.puntos === 'number' ? data.puntos : 0,
      victorias: typeof data.victorias === 'number' ? data.victorias : 0,
      badgesCount,
      bannerId,
      bannerImageUrl: bannerId ? (bannerMap[bannerId] ?? null) : null,
      rank: 0,
      createdAtSeconds: createdDate ? Math.floor(createdDate.getTime() / 1000) : 0,
    };

    const completenessScore = computeCompletenessScore(data, badgesCount);
    const existing = dedupedByUid.get(uid);
    if (!existing || completenessScore > existing.completenessScore) {
      dedupedByUid.set(uid, { entry, completenessScore });
    }
  }

  const entries = Array.from(dedupedByUid.values()).map((item) => item.entry);

  // Deterministic tie-breaker: higher points first, then earlier account creation
  entries.sort((a, b) => {
    if (b.puntos !== a.puntos) return b.puntos - a.puntos;
    return a.createdAtSeconds - b.createdAtSeconds;
  });

  const sliced = typeof maxEntries === 'number' ? entries.slice(0, maxEntries) : entries;
  return sliced.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}
