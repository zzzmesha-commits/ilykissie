export type DiscordStatus = 'online' | 'idle' | 'dnd' | 'offline';

export interface LanyardDiscordUser {
  id: string;
  username: string;
  global_name?: string | null;
  display_name?: string | null;
  avatar: string | null;
  discriminator: string;
  bot?: boolean;
  public_flags?: number;
  avatar_decoration_data?: {
    asset: string;
    sku_id?: string;
  } | null;
  clan?: {
    tag?: string | null;
    badge?: string | null;
    identity_guild_id?: string | null;
  } | null;
  primary_guild?: {
    tag?: string | null;
    badge?: string | null;
    identity_guild_id?: string | null;
  } | null;
}

export interface LanyardSpotify {
  track_id: string;
  timestamps: {
    start: number;
    end: number;
  };
  song: string;
  artist: string;
  album_art_url: string;
  album: string;
}

export interface LanyardActivity {
  id: string;
  name: string;
  type: number; // 0: Playing, 1: Streaming, 2: Listening, 3: Watching, 4: Custom, 5: Competing
  state?: string;
  details?: string;
  url?: string;
  application_id?: string;
  timestamps?: {
    start?: number;
    end?: number;
  };
  emoji?: {
    id?: string;
    name: string;
    animated?: boolean;
  };
  assets?: {
    large_image?: string;
    large_text?: string;
    small_image?: string;
    small_text?: string;
  };
}

export interface LanyardData {
  kv?: Record<string, string>;
  spotify: LanyardSpotify | null;
  discord_user: LanyardDiscordUser;
  discord_status: DiscordStatus;
  activities: LanyardActivity[];
  active_on_discord_web: boolean;
  active_on_discord_desktop: boolean;
  active_on_discord_mobile: boolean;
  active_on_discord_embedded?: boolean;
  listening_to_spotify: boolean;
}

export type SlotFetchState = 'disconnected' | 'loading' | 'connected' | 'not_monitored' | 'error';

export interface DuoSlotConfig {
  userId: string;
  label: string;
}

export interface SlotPresence {
  state: SlotFetchState;
  data: LanyardData | null;
  errorMessage: string | null;
  lastUpdated: number | null;
}
