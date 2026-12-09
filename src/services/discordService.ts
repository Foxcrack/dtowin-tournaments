import { DISCORD_CONFIG } from '@/config/discord';

const STATE_STORAGE_KEY = 'discord_oauth_state';
const PENDING_UID_STORAGE_KEY = 'discord_oauth_pending_uid';

export interface DiscordUserPayload {
  success?: boolean;
  id: string;
  username: string;
  avatar?: string | null;
  discriminator?: string | null;
}

function generateRandomState(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function initiateDiscordOAuth(currentUserUid: string): void {
  const state = generateRandomState();
  sessionStorage.setItem(STATE_STORAGE_KEY, state);
  sessionStorage.setItem(PENDING_UID_STORAGE_KEY, currentUserUid);

  const authUrl = new URL('https://discord.com/oauth2/authorize');
  authUrl.searchParams.set('client_id', DISCORD_CONFIG.CLIENT_ID);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('redirect_uri', DISCORD_CONFIG.getRedirectUri());
  authUrl.searchParams.set('scope', DISCORD_CONFIG.SCOPES.join(' '));
  authUrl.searchParams.set('state', state);

  window.location.href = authUrl.toString();
}

export function validateDiscordOAuthState(receivedState: string | null): boolean {
  const storedState = sessionStorage.getItem(STATE_STORAGE_KEY);
  sessionStorage.removeItem(STATE_STORAGE_KEY);
  return Boolean(storedState && receivedState && storedState === receivedState);
}

export function getPendingDiscordUid(): string | null {
  return sessionStorage.getItem(PENDING_UID_STORAGE_KEY);
}

export function clearPendingDiscordUid(): void {
  sessionStorage.removeItem(PENDING_UID_STORAGE_KEY);
}

export async function exchangeDiscordCode(code: string): Promise<DiscordUserPayload> {
  const redirectUri = DISCORD_CONFIG.getRedirectUri();
  const response = await fetch(DISCORD_CONFIG.FUNCTION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, redirectUri }),
    mode: 'cors',
  });

  if (!response.ok) {
    let message = `Error del servidor (${response.status})`;
    try {
      const errorData = (await response.json()) as { error?: string; details?: string };
      message = errorData.error || errorData.details || message;
    } catch {
      // ignore JSON parse failure
    }
    throw new Error(message);
  }

  const payload = (await response.json()) as DiscordUserPayload;
  if (!payload.id) {
    throw new Error('Respuesta inválida del servidor de Discord.');
  }

  return payload;
}
