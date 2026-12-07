import { useEffect, useState } from 'react';
import { BackgroundMusicPlayer } from './components/BackgroundMusicPlayer';
import { LanyardCard } from './components/LanyardCard';
import { useLanyardDuo } from './hooks/useLanyardDuo';

const PERMANENT_PROFILES = [
  { userId: '1501918788105408614', name: 'vanish' },
  { userId: '1376911185152053370', name: 'kissie' },
] as const;

const PERMANENT_IDS: [string, string] = [
  PERMANENT_PROFILES[0].userId,
  PERMANENT_PROFILES[1].userId,
];

const HQ_BG_SRC = '/assets/aistudio/29530d090eae46028ee5b311ebdc86db-enhanced_f842dca9.gif';
const FALLBACK_BG_GIF = '/bg-cat-hq.webp';

export default function App() {
  const [bgSrc, setBgSrc] = useState<string>(HQ_BG_SRC);
  const { slots, refreshSlot } = useLanyardDuo(PERMANENT_IDS);

  useEffect(() => {
    // Keep URL clean if any previous query params were present
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#09090b] flex items-center justify-center p-6 pb-24">
      {/* Full-HD Denoised & Upscaled Animated Cat Background */}
      <img
        src={bgSrc}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        onError={() => {
          if (bgSrc !== FALLBACK_BG_GIF) {
            setBgSrc(FALLBACK_BG_GIF);
          }
        }}
        className="pointer-events-none fixed inset-0 w-full h-full object-cover"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-black/25"
      />

      {/* Two Permanent Discord Lanyard Cards */}
      <main className="relative z-10 flex flex-wrap items-center justify-center gap-10 sm:gap-12 max-w-5xl px-6">
        <LanyardCard
          name={PERMANENT_PROFILES[0].name}
          userId={PERMANENT_PROFILES[0].userId}
          presence={slots[0]}
          topCatSrc="/cats/vanish-cat.png"
          topCatClassName="w-[172px] -top-[68px]"
          onRetry={() => void refreshSlot(0)}
        />
        <LanyardCard
          name={PERMANENT_PROFILES[1].name}
          userId={PERMANENT_PROFILES[1].userId}
          presence={slots[1]}
          topCatSrc="/cats/kissie-cat.png"
          topCatClassName="w-[164px] -top-[70px]"
          onRetry={() => void refreshSlot(1)}
        />
      </main>

      <BackgroundMusicPlayer />
    </div>
  );
}
