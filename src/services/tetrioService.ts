import { TETRIO_API_ENDPOINTS, TETRIO_RANK_ORDER } from '@/config/constants';
import type { TetrioGameAccount } from '@/types/user';

export function normalizeTetrioRank(rank?: string | null): string | null {
  if (!rank) return null;
  const normalized = rank.trim().toLowerCase();
  return normalized || null;
}

export function formatTetrioRank(rank?: string | null): string {
  const normalized = normalizeTetrioRank(rank);
  if (!normalized || normalized === 'z') return 'Sin clasificar';
  return normalized.toUpperCase();
}

export function getTetrioRankIconUrl(rank?: string | null): string | null {
  const normalized = normalizeTetrioRank(rank);
  if (!normalized) return null;
  const code = normalized.replace(/\+/g, 'p').replace(/-/g, 'm');
  return `https://tetrio.team2xh.net/images/ranks/${code}.png`;
}

/**
 * Compares two TETR.IO ranks.
 * Returns > 0 if `userRank` is strictly higher than `capRank`, 0 if equal, < 0 if lower.
 */
export function compareTetrioRanks(userRank?: string | null, capRank?: string | null): number {
  const normUser = normalizeTetrioRank(userRank) ?? 'z';
  const normCap = normalizeTetrioRank(capRank);
  if (!normCap) return -1;

  const userIdx = TETRIO_RANK_ORDER.indexOf(normUser as (typeof TETRIO_RANK_ORDER)[number]);
  const capIdx = TETRIO_RANK_ORDER.indexOf(normCap as (typeof TETRIO_RANK_ORDER)[number]);

  if (userIdx === -1 || capIdx === -1) return 0;
  return userIdx - capIdx;
}

interface TetrioApiResponse {
  success?: boolean;
  error?: string;
  account?: TetrioGameAccount;
}

export async function lookupTetrioAccount(username: string): Promise<TetrioGameAccount> {
  const cleaned = username.trim();
  if (!cleaned) {
    throw new Error('Debes ingresar un nombre de usuario de TETR.IO.');
  }

  let lastError: Error | null = null;
  const seen = new Set<string>();

  for (const baseEndpoint of TETRIO_API_ENDPOINTS) {
    if (!baseEndpoint || seen.has(baseEndpoint)) continue;
    seen.add(baseEndpoint);

    const url = `${baseEndpoint}?username=${encodeURIComponent(cleaned)}`;
    try {
      const response = await fetch(url);
      if (response.status === 404) {
        continue;
      }

      const payload = (await response.json()) as TetrioApiResponse;
      if (!response.ok || !payload.success || !payload.account) {
        throw new Error(payload.error || 'No se encontró el usuario en TETR.IO.');
      }

      return {
        ...payload.account,
        gameId: 'tetrio',
        rank: normalizeTetrioRank(payload.account.rank),
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Error consultando la API de TETR.IO.');
    }
  }

  throw lastError || new Error('No se pudo conectar con el servicio de TETR.IO.');
}
