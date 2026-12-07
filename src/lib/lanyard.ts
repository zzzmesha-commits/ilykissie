import type { DiscordStatus, LanyardActivity, LanyardData, LanyardDiscordUser } from '../types/lanyard';

export const LANYARD_REST_BASE = 'https://api.lanyard.rest/v1/users';
export const LANYARD_WS_URL = 'wss://api.lanyard.rest/socket';
export const LANYARD_INVITE_URL = 'https://discord.gg/lanyard';

// Public Lanyard creator ID for optional one-click live test
export const SAMPLE_LANYARD_IDS: [string, string] = [
  '94490510688792576', // Phineas (Lanyard creator)
  '156114103033790464', // Alistair (Lanyard maintainer)
];

export function isValidDiscordId(raw: string): boolean {
  return /^\d{17,20}$/.test(raw.trim());
}

export function cleanDiscordIdInput(raw: string): string {
  // Also supports pasting a discord.com/users/<id> link or <@id> mention
  const trimmed = raw.trim();
  const match = trimmed.match(/\b(\d{17,20})\b/);
  return match ? match[1] : trimmed;
}

export interface LanyardFetchResult {
  ok: boolean;
  data?: LanyardData;
  notMonitored?: boolean;
  errorMessage?: string;
}

export async function fetchLanyardUser(userId: string, signal?: AbortSignal): Promise<LanyardFetchResult> {
  const cleaned = userId.trim();
  if (!isValidDiscordId(cleaned)) {
    return {
      ok: false,
      errorMessage: 'Enter a valid 17–20 digit Discord User ID.',
    };
  }

  try {
    const res = await fetch(`${LANYARD_REST_BASE}/${cleaned}`, { signal });
    const json = await res.json().catch(() => null);

    if (res.ok && json?.success && json?.data) {
      return { ok: true, data: json.data as LanyardData };
    }

    const code = json?.error?.code;
    if (res.status === 404 || code === 'user_not_monitored') {
      return {
        ok: false,
        notMonitored: true,
        errorMessage: 'User is not monitored by Lanyard yet. Join discord.gg/lanyard once to activate live presence.',
      };
    }

    return {
      ok: false,
      errorMessage: json?.error?.message || `Unable to load Lanyard profile (HTTP ${res.status}).`,
    };
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      return { ok: false };
    }
    return {
      ok: false,
      errorMessage: 'Network error reaching api.lanyard.rest. Check your connection and retry.',
    };
  }
}

export function getDiscordAvatarUrl(user: LanyardDiscordUser, size = 256): string {
  if (user.avatar) {
    const ext = user.avatar.startsWith('a_') ? 'gif' : 'png';
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=${size}`;
  }
  try {
    const index =
      user.discriminator && user.discriminator !== '0'
        ? Number(user.discriminator) % 5
        : Number((BigInt(user.id) >> 22n) % 6n);
    return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
  } catch {
    return 'https://cdn.discordapp.com/embed/avatars/0.png';
  }
}

export function getAvatarDecorationUrl(user: LanyardDiscordUser): string | null {
  const asset = user.avatar_decoration_data?.asset;
  if (!asset) return null;
  return `https://cdn.discordapp.com/avatar-decoration-presets/${asset}.png?size=240&passthrough=true`;
}

export function getActivityAssetUrl(asset: string | undefined, applicationId?: string): string | null {
  if (!asset) return null;
  if (asset.startsWith('mp:external/')) {
    return `https://media.discordapp.net/${asset.slice('mp:'.length)}`;
  }
  if (asset.startsWith('spotify:')) {
    return `https://i.scdn.co/image/${asset.slice('spotify:'.length)}`;
  }
  if (asset.startsWith('http://') || asset.startsWith('https://')) {
    return asset;
  }
  if (applicationId) {
    return `https://cdn.discordapp.com/app-assets/${applicationId}/${asset}.png?size=256`;
  }
  return null;
}

export function getEmojiUrl(emoji?: LanyardActivity['emoji']): string | null {
  if (!emoji?.id) return null;
  return `https://cdn.discordapp.com/emojis/${emoji.id}.${emoji.animated ? 'gif' : 'webp'}?size=48`;
}

export function getStatusLabel(status: DiscordStatus): string {
  switch (status) {
    case 'online':
      return 'Online';
    case 'idle':
      return 'Idle';
    case 'dnd':
      return 'Do Not Disturb';
    case 'offline':
    default:
      return 'Offline';
  }
}

export function getActivityVerb(type: number): string {
  switch (type) {
    case 0:
      return 'Playing';
    case 1:
      return 'Streaming';
    case 2:
      return 'Listening to';
    case 3:
      return 'Watching';
    case 5:
      return 'Competing in';
    default:
      return 'Active in';
  }
}

export function formatDurationMs(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}
