import React, { useEffect, useRef, useState } from 'react';
import { Music2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

const VIDEO_ID = 'zQIu1V1ZzC4';
const START_SECONDS = 90; // 1:30
const TRACK_TITLE = 'Adie - Tahanan';

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (volume: number) => void;
  getPlayerState: () => number;
  getCurrentTime: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    options: {
      videoId: string;
      width?: number | string;
      height?: number | string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onStateChange?: (e: { target: YTPlayer; data: number }) => void;
      };
    }
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const BackgroundMusicPlayer: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const userPausedRef = useRef(false);
  const startedRef = useRef(false);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(START_SECONDS);
  const [needsGesture, setNeedsGesture] = useState(false);

  useEffect(() => {
    let mounted = true;
    let timeInterval = 0;

    const initPlayer = () => {
      if (!mounted || !hostRef.current || !window.YT?.Player) return;
      if (playerRef.current) return;

      const player = new window.YT.Player(hostRef.current, {
        videoId: VIDEO_ID,
        width: 240,
        height: 240,
        playerVars: {
          autoplay: 1,
          start: START_SECONDS,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            if (!mounted) return;
            const p = e.target;
            setIsReady(true);
            p.unMute?.();
            p.setVolume(80);
            setIsMuted(false);
            p.seekTo(START_SECONDS, true);
            p.playVideo();

            // Check if the browser blocked unmuted autoplay without muting it
            window.setTimeout(() => {
              if (!mounted || userPausedRef.current) return;
              const st = p.getPlayerState?.();
              if (st !== 1 && st !== 3) {
                setNeedsGesture(true);
              }
            }, 500);
          },
          onStateChange: (e) => {
            if (!mounted) return;
            const state = e.data;
            if (state === 1) {
              startedRef.current = true;
              setIsPlaying(true);
              setNeedsGesture(false);
              e.target.unMute?.();
              setIsMuted(false);
            } else if (state === 2) {
              setIsPlaying(false);
            } else if (state === 0) {
              // Loop cleanly back to 1:30
              e.target.seekTo(START_SECONDS, true);
              e.target.playVideo();
            }
          },
        },
      });

      playerRef.current = player;

      timeInterval = window.setInterval(() => {
        if (!mounted || !playerRef.current) return;
        const t = playerRef.current.getCurrentTime?.();
        if (typeof t === 'number' && !Number.isNaN(t) && t > 0) {
          setCurrentTime(t);
        }
      }, 500);
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        initPlayer();
      };

      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.head.appendChild(script);
      }
    }

    // Start unmuted playback from 1:30 immediately on first interaction if browser blocked autoplay
    const handleFirstInteraction = () => {
      if (startedRef.current || userPausedRef.current) return;
      const p = playerRef.current;
      if (!p) return;

      const st = p.getPlayerState?.();
      if (st !== 1 && st !== 3) {
        p.unMute?.();
        p.setVolume?.(80);
        setIsMuted(false);
        const t = p.getCurrentTime?.() ?? 0;
        if (t < START_SECONDS - 1) {
          p.seekTo(START_SECONDS, true);
        }
        p.playVideo();
        setNeedsGesture(false);
      } else {
        startedRef.current = true;
      }
    };

    window.addEventListener('pointerdown', handleFirstInteraction, { passive: true });
    window.addEventListener('touchstart', handleFirstInteraction, { passive: true });
    window.addEventListener('keydown', handleFirstInteraction);

    return () => {
      mounted = false;
      window.clearInterval(timeInterval);
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore cleanup errors
      }
      playerRef.current = null;
    };
  }, []);

  const handleTogglePlay = () => {
    const p = playerRef.current;
    if (!p) return;

    if (isPlaying) {
      userPausedRef.current = true;
      p.pauseVideo();
      setIsPlaying(false);
    } else {
      userPausedRef.current = false;
      p.unMute?.();
      p.setVolume?.(80);
      setIsMuted(false);
      if ((p.getCurrentTime?.() ?? 0) < START_SECONDS - 1) {
        p.seekTo(START_SECONDS, true);
      }
      p.playVideo();
      setNeedsGesture(false);
    }
  };

  const handleToggleMute = () => {
    const p = playerRef.current;
    if (!p) return;
    if (isMuted) {
      p.unMute();
      setIsMuted(false);
    } else {
      p.mute();
      setIsMuted(true);
    }
  };

  const handleRestartAt130 = () => {
    const p = playerRef.current;
    if (!p) return;
    userPausedRef.current = false;
    p.unMute?.();
    p.setVolume?.(80);
    setIsMuted(false);
    p.seekTo(START_SECONDS, true);
    p.playVideo();
    setCurrentTime(START_SECONDS);
    setNeedsGesture(false);
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] -top-[9999px] w-[240px] h-[240px] opacity-0 overflow-hidden"
      >
        <div ref={hostRef} />
      </div>

      <aside
        aria-label="Background music player"
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 w-fit max-w-[92vw] rounded-2xl border-[1.5px] border-[#f29cb9] bg-[#ffe5ef]/95 px-3.5 py-2 shadow-[0_12px_32px_rgba(236,72,153,0.24)] flex items-center gap-3 text-[#23131b]"
      >
        <button
          type="button"
          onClick={handleTogglePlay}
          disabled={!isReady}
          aria-label={isPlaying ? 'Pause music' : 'Play music'}
          title={isPlaying ? 'Pause' : 'Play from 1:30'}
          className="w-8 h-8 rounded-xl bg-[#ffacc9]/75 hover:bg-[#ff96bb] border border-[#f29cb9] flex items-center justify-center text-[#23131b] transition-colors shrink-0 disabled:opacity-50"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
        </button>

        <div className="min-w-0 flex items-center gap-2">
          <Music2 className="w-3.5 h-3.5 text-[#8d3c5e] shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate max-w-[180px] sm:max-w-[230px]">
              {TRACK_TITLE}
            </p>
            <p className="text-[10px] font-mono-tabular text-[#6e3a52] whitespace-nowrap">
              {needsGesture && !isPlaying ? 'Click anywhere to play · 01:30' : formatTime(currentTime)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 pl-1 border-l border-[#f29cb9]/60">
          <button
            type="button"
            onClick={handleRestartAt130}
            disabled={!isReady}
            title="Jump to 1:30"
            aria-label="Restart song at 1:30"
            className="p-1.5 rounded-lg text-[#6e3a52] hover:text-[#23131b] hover:bg-white/50 transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            disabled={!isReady}
            title={isMuted ? 'Unmute' : 'Mute'}
            aria-label={isMuted ? 'Unmute music' : 'Mute music'}
            className="p-1.5 rounded-lg text-[#6e3a52] hover:text-[#23131b] hover:bg-white/50 transition-colors disabled:opacity-50"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </aside>
    </>
  );
};
