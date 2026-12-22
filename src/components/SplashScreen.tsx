import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

/** Minimalist geometric gold fox emblem matching the RED FOX studio mark */
function RedFoxMark() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="w-11 h-11 sm:w-12 sm:h-12"
      aria-hidden="true"
    >
      {/* Left Ear */}
      <path
        d="M15 24 L20 9 L30 21 Z"
        fill="none"
        stroke="url(#rfGold)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Right Ear */}
      <path
        d="M49 24 L44 9 L34 21 Z"
        fill="none"
        stroke="url(#rfGold)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Inner Ear facets */}
      <path d="M20 13 L26 20 L18 22 Z" fill="url(#rfGold)" opacity="0.4" />
      <path d="M44 13 L38 20 L46 22 Z" fill="url(#rfGold)" opacity="0.4" />
      {/* Outer Face diamond */}
      <path
        d="M15 24 L32 20 L49 24 L53 35 L32 54 L11 35 Z"
        fill="none"
        stroke="url(#rfGold)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Cheeks geometric lines */}
      <path
        d="M11 35 L25 36 L32 54 M53 35 L39 36 L32 54"
        fill="none"
        stroke="url(#rfGold)"
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity="0.85"
      />
      {/* Brow / Forehead wedge */}
      <path
        d="M32 20 L27 33 L32 45 L37 33 Z"
        fill="url(#rfGold)"
        opacity="0.22"
      />
      <path
        d="M21 29 L27 33 M43 29 L37 33"
        stroke="url(#rfGold)"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {/* Eyes */}
      <path
        d="M22 33 L26 34.5 M42 33 L38 34.5"
        stroke="url(#rfGold)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Nose */}
      <path d="M29 45 L35 45 L32 49.5 Z" fill="url(#rfGold)" />
      <defs>
        <linearGradient id="rfGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ecd08e" />
          <stop offset="50%" stopColor="#c9a45c" />
          <stop offset="100%" stopColor="#a77f38" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Central illuminated Mushaf app icon inside a luminous rounded squircle */
function MushafAppIcon() {
  return (
    <svg
      viewBox="0 0 220 220"
      className="w-36 h-36 sm:w-44 sm:h-44 drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="sqBg" cx="50%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#147a58" />
          <stop offset="58%" stopColor="#0a4c37" />
          <stop offset="100%" stopColor="#063124" />
        </radialGradient>
        <linearGradient id="iconGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f0d99b" />
          <stop offset="52%" stopColor="#c9a45c" />
          <stop offset="100%" stopColor="#a67e36" />
        </linearGradient>
      </defs>

      {/* Rounded squircle body */}
      <rect x="6" y="6" width="208" height="208" rx="48" fill="url(#sqBg)" />
      <rect
        x="7"
        y="7"
        width="206"
        height="206"
        rx="47"
        fill="none"
        stroke="url(#iconGold)"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />

      {/* Sacred Mihrab Arch framing the Quran */}
      <path
        d="M68 154 V104 C68 78 88 60 110 47 C132 60 152 78 152 104 V154"
        fill="none"
        stroke="url(#iconGold)"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M78 151 V107 C78 87 93 72 110 61 C127 72 142 87 142 107 V151"
        fill="none"
        stroke="url(#iconGold)"
        strokeOpacity="0.45"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Crescent & Star */}
      <path
        d="M117 95 A14 14 0 1 1 102 82 A10.5 10.5 0 1 0 117 95 Z"
        fill="url(#iconGold)"
      />
      <path
        d="M121 91 L122.7 95.8 L127.8 95.8 L123.7 98.8 L125.3 103.6 L121 100.6 L116.7 103.6 L118.3 98.8 L114.2 95.8 L119.3 95.8 Z"
        fill="url(#iconGold)"
      />

      {/* Open Quran (Mushaf) resting gracefully */}
      <path
        d="M57 134 C76 129 94 134 110 144 C126 134 144 129 163 134 V162 C144 157 126 162 110 172 C94 162 76 157 57 162 Z"
        fill="#062e22"
        stroke="url(#iconGold)"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <line
        x1="110"
        y1="144"
        x2="110"
        y2="172"
        stroke="url(#iconGold)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Delicate gold page line accents */}
      <path
        d="M69 144 C81 142 93 145 101 150 M69 152 C81 150 93 153 101 158"
        fill="none"
        stroke="url(#iconGold)"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M151 144 C139 142 127 145 119 150 M151 152 C139 150 127 153 119 158"
        fill="none"
        stroke="url(#iconGold)"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    // Allow users to savor the smooth entrance, then fade smoothly into the Mushaf
    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 2700);

    const finishTimer = window.setTimeout(() => {
      onFinish();
    }, 3350);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(finishTimer);
    };
  }, [onFinish]);

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(onFinish, 520);
  };

  return (
    <div
      onClick={handleSkip}
      role="presentation"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between overflow-hidden select-none cursor-pointer transition-all duration-700 ease-out ${
        exiting ? 'opacity-0 scale-[1.035] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        minHeight: '100dvh',
        background:
          'radial-gradient(circle at 50% 42%, #115f46 0%, #093b2c 48%, #052219 100%)',
      }}
    >
      {/* Delicate outer rounded hairline gold frame matching the reference */}
      <div
        className="splash-frame pointer-events-none absolute inset-4 sm:inset-6 rounded-[2rem] border"
        style={{ borderColor: 'rgba(201, 164, 92, 0.24)' }}
        aria-hidden="true"
      >
        {/* Bottom center gold diamond finial on frame */}
        <span
          className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45"
          style={{ backgroundColor: '#c9a45c' }}
        />
      </div>

      {/* Restrained floating gold dust motes */}
      <span
        className="splash-mote pointer-events-none absolute top-[28%] right-[18%] w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: '#e5c882', animationDelay: '0.2s' }}
        aria-hidden="true"
      />
      <span
        className="splash-mote pointer-events-none absolute top-[62%] left-[22%] w-1 h-1 rounded-full"
        style={{ backgroundColor: '#e5c882', animationDelay: '1.6s' }}
        aria-hidden="true"
      />
      <span
        className="splash-mote pointer-events-none absolute bottom-[22%] right-[15%] w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: '#c9a45c', animationDelay: '0.9s' }}
        aria-hidden="true"
      />

      {/* Top spacer for vertical balance */}
      <div className="h-12 sm:h-16 shrink-0" aria-hidden="true" />

      {/* Center composition: Title + Divider + Rotating Orbits + App Icon */}
      <div className="relative flex flex-col items-center justify-center px-6">
        <h1
          className="splash-title font-amiri font-bold text-4xl sm:text-5xl md:text-[3.4rem] tracking-normal text-center leading-tight"
          style={{ color: '#f6f1e6' }}
        >
          المصحف الشريف
        </h1>

        {/* Fine gold horizontal rule with center diamond */}
        <div
          className="splash-divider flex items-center justify-center gap-2.5 w-44 sm:w-52 my-6 sm:my-7"
          aria-hidden="true"
        >
          <div
            className="h-px flex-1"
            style={{
              background:
                'linear-gradient(90deg, rgba(201,164,92,0) 0%, rgba(201,164,92,0.7) 100%)',
            }}
          />
          <span
            className="w-2.5 h-2.5 rotate-45 border shrink-0"
            style={{ borderColor: '#d9b974', backgroundColor: '#0c4b37' }}
          />
          <div
            className="h-px flex-1"
            style={{
              background:
                'linear-gradient(270deg, rgba(201,164,92,0) 0%, rgba(201,164,92,0.7) 100%)',
            }}
          />
        </div>

        {/* Illuminated App Icon surrounded by slow rotating geometric mandalas */}
        <div className="relative flex items-center justify-center w-64 h-64 sm:w-72 sm:h-72">
          {/* Soft ambient emerald-gold glow behind icon */}
          <div
            className="splash-glow absolute w-48 h-48 sm:w-56 sm:h-56 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(201,164,92,0.22) 0%, rgba(20,122,88,0.16) 45%, transparent 72%)',
            }}
            aria-hidden="true"
          />

          {/* Outer dashed orbit ring */}
          <svg
            viewBox="0 0 280 280"
            className="splash-orbit-cw absolute inset-0 w-full h-full pointer-events-none opacity-45"
            aria-hidden="true"
          >
            <circle
              cx="140"
              cy="140"
              r="128"
              fill="none"
              stroke="#c9a45c"
              strokeWidth="1"
              strokeDasharray="3 8"
            />
          </svg>

          {/* Inner counter-rotating square geometry */}
          <div
            className="splash-orbit-ccw absolute w-44 h-44 sm:w-52 sm:h-52 rounded-[2.4rem] border pointer-events-none"
            style={{ borderColor: 'rgba(201, 164, 92, 0.24)' }}
            aria-hidden="true"
          />

          {/* Static subtle outer frame diamond */}
          <div
            className="absolute w-44 h-44 sm:w-52 sm:h-52 rounded-[2.4rem] border pointer-events-none"
            style={{ borderColor: 'rgba(201, 164, 92, 0.2)' }}
            aria-hidden="true"
          />

          {/* Main Squircle Mushaf App Icon */}
          <div className="splash-icon-wrap relative z-10 flex items-center justify-center">
            <MushafAppIcon />
          </div>
        </div>
      </div>

      {/* Bottom Studio Signature: RED FOX */}
      <div className="splash-credit pb-10 sm:pb-12 flex flex-col items-center gap-1.5">
        <RedFoxMark />
        <p
          className="text-xs sm:text-sm font-ui mt-1"
          style={{ color: 'rgba(246, 241, 230, 0.85)' }}
        >
          من تطوير
        </p>
        <p
          className="font-ui font-bold text-sm sm:text-base tracking-[0.28em] uppercase"
          dir="ltr"
          style={{ color: '#dfc076' }}
        >
          RED FOX
        </p>
      </div>
    </div>
  );
}
