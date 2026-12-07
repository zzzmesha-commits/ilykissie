import React, { useEffect, useState } from 'react';
import { Gamepad2, Music2, RefreshCw } from 'lucide-react';
import {
  formatDurationMs,
  getActivityAssetUrl,
  getAvatarDecorationUrl,
  getDiscordAvatarUrl,
  getEmojiUrl,
  getStatusLabel,
  LANYARD_INVITE_URL,
} from '../lib/lanyard';
import type { DiscordStatus, SlotPresence } from '../types/lanyard';

interface LanyardCardProps {
  name: string;
  userId: string;
  presence: SlotPresence;
  topCatSrc: string;
  topCatClassName?: string;
  onRetry: () => void;
}

const STATUS_DOT_COLOR: Record<DiscordStatus, string> = {
  online: 'bg-[#23A55A]',
  idle: 'bg-[#F0B232]',
  dnd: 'bg-[#F23F43]',
  offline: 'bg-[#747F8D]',
};

const CardCatEars: React.FC<{ offsetDelay?: boolean }> = ({ offsetDelay = false }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 340 52"
    fill="none"
    className="pointer-events-none absolute -top-[42px] left-0 w-full h-[52px] z-20 drop-shadow-[0_-4px_12px_rgba(236,72,153,0.2)] overflow-visible"
  >
    {/* Left Cat Ear */}
    <g
      style={{
        transformBox: 'view-box',
        transformOrigin: '60px 48px',
        animationDelay: offsetDelay ? '1.3s' : '0s',
      }}
      className="animate-[ear-twitch-left_4.8s_ease-in-out_infinite]"
    >
      <path
        d="M18 51 C17 29 24 10 37 4 C51 -1 81 18 109 46 L18 51 Z"
        fill="#ffe5ef"
      />
      <path
        d="M19 49 C18 28 24.5 10 37 4.5 C50.5 -0.5 79.5 18 106 44"
        stroke="#f29cb9"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M33 41 C32.5 27 36.5 15 43 12.5 C52 9.5 68 22 83 38 Z"
        fill="#ffacc9"
      />
    </g>

    {/* Right Cat Ear */}
    <g
      style={{
        transformBox: 'view-box',
        transformOrigin: '280px 48px',
        animationDelay: offsetDelay ? '2.1s' : '0.8s',
      }}
      className="animate-[ear-twitch-right_5.4s_ease-in-out_infinite]"
    >
      <path
        d="M322 51 C323 29 316 10 303 4 C289 -1 259 18 231 46 L322 51 Z"
        fill="#ffe5ef"
      />
      <path
        d="M321 49 C322 28 315.5 10 303 4.5 C289.5 -0.5 260.5 18 234 44"
        stroke="#f29cb9"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M307 41 C307.5 27 303.5 15 297 12.5 C288 9.5 272 22 257 38 Z"
        fill="#ffacc9"
      />
    </g>
  </svg>
);

/**
 * Overlaid directly onto the center of the circular profile avatar
 * so the yellow oval nose sits at the center of the profile and
 * the whiskers frame both cheeks.
 */
const ProfileWhiskersOverlay: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 240 60"
    fill="none"
    className="pointer-events-none absolute left-1/2 top-[58%] -translate-x-1/2 -translate-y-1/2 w-[232px] h-[58px] z-20 drop-shadow-[0_0_2px_rgba(255,229,239,0.85)]"
  >
    {/* Left Whiskers */}
    <path
      d="M8 17 Q28 15 48 18"
      stroke="#141414"
      strokeWidth="4.6"
      strokeLinecap="round"
    />
    <path
      d="M14 31 Q32 29 48 28"
      stroke="#141414"
      strokeWidth="4.6"
      strokeLinecap="round"
    />
    <path
      d="M17 45 Q34 41 50 37"
      stroke="#141414"
      strokeWidth="4.6"
      strokeLinecap="round"
    />

    {/* Center Yellow Oval Nose at the center of the profile */}
    <ellipse
      cx="120"
      cy="28"
      rx="11"
      ry="7.2"
      fill="#FAD648"
      stroke="#141414"
      strokeWidth="3.8"
    />

    {/* Right Whiskers */}
    <path
      d="M232 17 Q212 15 192 18"
      stroke="#141414"
      strokeWidth="4.6"
      strokeLinecap="round"
    />
    <path
      d="M226 31 Q208 29 192 28"
      stroke="#141414"
      strokeWidth="4.6"
      strokeLinecap="round"
    />
    <path
      d="M223 45 Q206 41 190 37"
      stroke="#141414"
      strokeWidth="4.6"
      strokeLinecap="round"
    />
  </svg>
);

export const LanyardCard: React.FC<LanyardCardProps> = ({
  name,
  userId,
  presence,
  topCatSrc,
  topCatClassName = 'w-[168px] -top-[69px]',
  onRetry,
}) => {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setAvatarFailed(false);
  }, [userId, presence.data?.discord_user?.avatar]);

  const hasTimestamps = Boolean(
    presence.data?.spotify?.timestamps ||
      presence.data?.activities?.some((a) => a.type !== 4 && a.timestamps?.start)
  );

  useEffect(() => {
    if (!hasTimestamps) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasTimestamps]);

  const topCatElement = (
    <>
      {/* Grounded contact shadow where the cat's belly rests on the card edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[2px] left-1/2 -translate-x-1/2 w-[134px] h-[12px] rounded-full bg-[#c94f7c]/35 blur-[5px] z-[25]"
      />
      <img
        src={topCatSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        style={{ transformOrigin: '50% 66%' }}
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 h-auto z-30 select-none drop-shadow-[0_4px_6px_rgba(148,38,82,0.2)] animate-[cat-breathe_3.6s_ease-in-out_infinite] ${topCatClassName}`}
      />
    </>
  );

  // Loading Portrait Card
  if (presence.state === 'loading' && !presence.data) {
    return (
      <div className="relative w-[320px] sm:w-[340px] h-[450px] mt-20">
        <CardCatEars offsetDelay={name === 'kissie'} />
        {topCatElement}
        <article className="relative w-full h-full rounded-3xl overflow-hidden border-[1.5px] border-[#f29cb9] bg-gradient-to-b from-[#ffe5ef] via-[#ffd5e5] to-[#ffc2d8] shadow-[0_24px_60px_rgba(236,72,153,0.3)] flex flex-col items-center justify-center px-6">
          <div className="relative w-[156px] h-[156px]">
            <div className="w-full h-full rounded-full bg-white/60 animate-pulse" />
            <ProfileWhiskersOverlay />
          </div>
          <div className="mt-5 h-6 w-28 rounded bg-white/60 animate-pulse" />
        </article>
      </div>
    );
  }

  // Fallback Portrait Card when Lanyard hasn't monitored the user yet
  if (presence.state === 'not_monitored' || presence.state === 'error' || !presence.data) {
    const fallbackAvatar = (() => {
      try {
        const index = Number((BigInt(userId) >> 22n) % 6n);
        return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
      } catch {
        return 'https://cdn.discordapp.com/embed/avatars/0.png';
      }
    })();

    return (
      <div className="group relative w-[320px] sm:w-[340px] h-[450px] mt-20">
        <CardCatEars offsetDelay={name === 'kissie'} />
        {topCatElement}
        <article className="relative w-full h-full rounded-3xl overflow-hidden border-[1.5px] border-[#f29cb9] bg-gradient-to-b from-[#ffe5ef] via-[#ffd5e5] to-[#ffc2d8] shadow-[0_24px_60px_rgba(236,72,153,0.3)] flex flex-col items-center justify-center px-6 text-center select-none">
          <button
            type="button"
            onClick={onRetry}
            title="Refresh Lanyard presence"
            aria-label={`Refresh ${name} presence`}
            className="absolute top-3.5 right-3.5 z-20 p-2 rounded-xl bg-white/55 border border-[#f29cb9]/60 text-[#6e3a52] hover:text-[#2c1520] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <div className="relative z-10 flex flex-col items-center w-full -mt-3">
            <div className="relative w-[156px] h-[156px]">
              <img
                src={fallbackAvatar}
                alt={`${name} avatar`}
                referrerPolicy="no-referrer"
                className="w-[156px] h-[156px] rounded-full object-cover ring-[4px] ring-[#fff5f8] bg-[#ffd2e2] shadow-md"
              />
              <ProfileWhiskersOverlay />
              <span
                title="Offline / Not synced"
                className="absolute bottom-1.5 right-1.5 z-30 w-6 h-6 rounded-full ring-[4px] ring-[#ffe0ec] bg-[#747F8D]"
              />
            </div>

            <h2 className="mt-5 font-display text-[25px] font-bold tracking-tight text-[#23131b] max-w-full truncate">
              {name}
            </h2>
          </div>

          {presence.state === 'not_monitored' && (
            <div className="absolute bottom-4 left-4 right-4 z-10 text-center">
              <a
                href={LANYARD_INVITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[#703d55] hover:text-[#23131b] underline underline-offset-2 transition-colors"
              >
                Join discord.gg/lanyard to sync
              </a>
            </div>
          )}
        </article>
      </div>
    );
  }

  // Connected Big Pink Portrait Card
  const { data } = presence;
  const user = data.discord_user;
  const discordDisplayName = user.global_name || user.display_name || user.username;
  const avatarUrl = getDiscordAvatarUrl(user, 512);
  const decorationUrl = getAvatarDecorationUrl(user);
  const statusLabel = getStatusLabel(data.discord_status);

  const customStatus = data.activities.find((act) => act.type === 4);
  const customEmojiUrl = getEmojiUrl(customStatus?.emoji);
  const primaryActivity = data.activities.find(
    (act) => act.type !== 4 && !(data.listening_to_spotify && act.id === 'spotify:1')
  );

  const spotify = data.listening_to_spotify && data.spotify ? data.spotify : null;
  const spotifyDuration = spotify
    ? Math.max(1000, spotify.timestamps.end - spotify.timestamps.start)
    : 0;
  const spotifyElapsed = spotify
    ? Math.min(spotifyDuration, Math.max(0, now - spotify.timestamps.start))
    : 0;

  const activityThumb = primaryActivity
    ? getActivityAssetUrl(primaryActivity.assets?.large_image, primaryActivity.application_id)
    : null;

  const hasBottomBar = Boolean(spotify || primaryActivity);

  return (
    <div className="relative w-[320px] sm:w-[340px] h-[450px] mt-20">
      <CardCatEars offsetDelay={name === 'kissie'} />
      {topCatElement}
      <article className="relative w-full h-full rounded-3xl overflow-hidden border-[1.5px] border-[#f29cb9] bg-gradient-to-b from-[#ffe5ef] via-[#ffd5e5] to-[#ffc2d8] shadow-[0_24px_60px_rgba(236,72,153,0.3)] flex flex-col items-center justify-center px-6 text-center select-none">
        {/* Subtle soft-pink blended avatar texture */}
        {!avatarFailed && (
          <img
            src={avatarUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 opacity-[0.14] mix-blend-multiply"
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#ffe5ef]/75 via-[#ffd5e5]/70 to-[#ffb8d2]/85"
        />

        {/* Big Centered Avatar with Whiskers & Nose centered on it */}
        <div className={`relative z-10 flex flex-col items-center w-full ${hasBottomBar ? '-mt-10' : '-mt-3'}`}>
          <div className="relative w-[156px] h-[156px]">
            {!avatarFailed ? (
              <img
                src={avatarUrl}
                alt={`${name} Discord avatar`}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-[156px] h-[156px] rounded-full object-cover ring-[4px] ring-[#fff5f8] bg-[#ffd2e2] shadow-md"
              />
            ) : (
              <div className="w-[156px] h-[156px] rounded-full ring-[4px] ring-[#fff5f8] bg-[#f7b6ce] flex items-center justify-center text-3xl font-bold text-[#23131b]">
                {name.slice(0, 2).toUpperCase()}
              </div>
            )}

            {decorationUrl && (
              <img
                src={decorationUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute -inset-3 w-[180px] h-[180px] object-contain"
              />
            )}

            <ProfileWhiskersOverlay />

            <span
              title={statusLabel}
              aria-label={statusLabel}
              className={`absolute bottom-1.5 right-1.5 z-30 w-6 h-6 rounded-full ring-[4px] ring-[#ffe0ec] ${STATUS_DOT_COLOR[data.discord_status]}`}
            />
          </div>

          <h2 className="mt-5 font-display text-[25px] font-bold tracking-tight text-[#23131b] max-w-full truncate">
            {name}
          </h2>

          <p className="mt-0.5 text-xs font-medium text-[#6e3a52] truncate max-w-full">
            {discordDisplayName !== name ? `${discordDisplayName} · @${user.username}` : `@${user.username}`}
          </p>

          {customStatus && (customStatus.state || customStatus.emoji) && (
            <div className="mt-2 flex items-center justify-center gap-1.5 text-[13px] text-[#4a2335] max-w-full">
              {customEmojiUrl ? (
                <img
                  src={customEmojiUrl}
                  alt={customStatus.emoji?.name || ''}
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 object-contain shrink-0"
                />
              ) : customStatus.emoji?.name ? (
                <span className="shrink-0">{customStatus.emoji.name}</span>
              ) : null}
              {customStatus.state && <span className="truncate">{customStatus.state}</span>}
            </div>
          )}
        </div>

        {/* Compact Frosted Pink Activity Footer (Spotify or Game) */}
        {(spotify || primaryActivity) && (
          <div className="absolute bottom-4 left-4 right-4 z-10 rounded-2xl bg-white/85 border border-[#f29cb9]/70 px-3.5 py-2.5 flex items-center gap-3 text-left">
            {spotify ? (
              <>
                <img
                  src={spotify.album_art_url}
                  alt={spotify.album}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#23131b] truncate">
                    <Music2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                    <span className="truncate">{spotify.song}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#6e3a52]">
                    <span className="truncate">{spotify.artist}</span>
                    <span className="font-mono-tabular shrink-0">
                      {formatDurationMs(spotifyElapsed)}
                    </span>
                  </div>
                </div>
              </>
            ) : primaryActivity ? (
              <>
                {activityThumb ? (
                  <img
                    src={activityThumb}
                    alt={primaryActivity.name}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-[#ffd4e4] flex items-center justify-center text-[#6e3a52] shrink-0">
                    <Gamepad2 className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#23131b] truncate">
                    {primaryActivity.name}
                  </p>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#6e3a52]">
                    <span className="truncate">
                      {primaryActivity.details || primaryActivity.state || statusLabel}
                    </span>
                    {primaryActivity.timestamps?.start && (
                      <span className="font-mono-tabular shrink-0">
                        {formatDurationMs(now - primaryActivity.timestamps.start)}
                      </span>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}
      </article>
    </div>
  );
};
