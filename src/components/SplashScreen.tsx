import { useEffect, useState } from 'react';

interface SplashScreenProps {
  ready?: boolean;
  onFinish: () => void;
}

/** Unified studio emblem matching all RED FOX apps: flat radiant gold mark directly on cover */
function RedFoxMark() {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <span
        className="font-ui font-bold text-lg tracking-wider"
        style={{ color: '#dfc076' }}
        aria-hidden="true"
      >
        RF
      </span>
    );
  }

  return (
    <img
      src="/redfox-gold.png"
      alt="RED FOX"
      onError={() => setImgError(true)}
      className="w-12 h-12 sm:w-14 sm:h-14 object-contain select-none"
    />
  );
}

/** Central open Mushaf app icon matching the official launcher icon */
function MushafAppIcon() {
  return (
    <svg
      viewBox="0 0 512 512"
      className="w-36 h-36 sm:w-44 sm:h-44"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="sqBg" cx="50%" cy="32%" r="78%">
          <stop offset="0%" stopColor="#147353" />
          <stop offset="62%" stopColor="#094231" />
          <stop offset="100%" stopColor="#05261c" />
        </radialGradient>
        <linearGradient id="iconGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f2da9a" />
          <stop offset="50%" stopColor="#cda657" />
          <stop offset="100%" stopColor="#9e762c" />
        </linearGradient>
        <linearGradient id="spPageL" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f5ecd6" />
          <stop offset="78%" stopColor="#fbf5e7" />
          <stop offset="100%" stopColor="#dfd0ae" />
        </linearGradient>
        <linearGradient id="spPageR" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#dfd0ae" />
          <stop offset="22%" stopColor="#fbf5e7" />
          <stop offset="100%" stopColor="#f5ecd6" />
        </linearGradient>
      </defs>

      <rect width="512" height="512" rx="112" fill="url(#sqBg)" />
      <rect
        x="24"
        y="24"
        width="464"
        height="464"
        rx="92"
        fill="none"
        stroke="url(#iconGold)"
        strokeOpacity="0.34"
        strokeWidth="3.5"
      />

      <g transform="translate(256 122)">
        <polygon points="0,-24 7,-7 24,0 7,7 0,24 -7,7 -24,0 -7,-7" fill="url(#iconGold)" />
        <circle cx="0" cy="0" r="5" fill="#094231" />
      </g>

      <path
        d="M78 216 Q72 216 72 224 V358 Q72 368 82 368 H222 Q242 368 256 382 Q270 368 290 368 H430 Q440 368 440 358 V224 Q440 216 434 216 Z"
        fill="#06291e"
        stroke="url(#iconGold)"
        strokeWidth="11"
        strokeLinejoin="round"
      />
      <path
        d="M96 196 Q172 182 256 218 V352 Q174 322 96 340 Z"
        fill="url(#spPageL)"
        stroke="url(#iconGold)"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M416 196 Q340 182 256 218 V352 Q338 322 416 340 Z"
        fill="url(#spPageR)"
        stroke="url(#iconGold)"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path d="M120 226 Q176 218 232 238" fill="none" stroke="#b9934b" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M120 256 Q176 248 232 268" fill="none" stroke="#144534" strokeOpacity="0.72" strokeWidth="7" strokeLinecap="round" />
      <path d="M120 286 Q176 278 232 298" fill="none" stroke="#144534" strokeOpacity="0.72" strokeWidth="7" strokeLinecap="round" />
      <path d="M120 314 Q166 306 214 320" fill="none" stroke="#144534" strokeOpacity="0.55" strokeWidth="7" strokeLinecap="round" />
      <path d="M392 226 Q336 218 280 238" fill="none" stroke="#b9934b" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M392 256 Q336 248 280 268" fill="none" stroke="#144534" strokeOpacity="0.72" strokeWidth="7" strokeLinecap="round" />
      <path d="M392 286 Q336 278 280 298" fill="none" stroke="#144534" strokeOpacity="0.72" strokeWidth="7" strokeLinecap="round" />
      <path d="M392 314 Q346 306 298 320" fill="none" stroke="#144534" strokeOpacity="0.55" strokeWidth="7" strokeLinecap="round" />
      <line x1="256" y1="216" x2="256" y2="354" stroke="#9e762c" strokeWidth="5" strokeLinecap="round" />
      <path d="M244 344 H268 V422 L256 408 L244 422 Z" fill="url(#iconGold)" />
    </svg>
  );
}

export function SplashScreen({ ready = true, onFinish }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinElapsed(true), 950);
    // Safety cap so splash never hangs on slow/old devices
    const maxTimer = window.setTimeout(() => setExiting(true), 1900);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  useEffect(() => {
    if (minElapsed && ready) {
      setExiting(true);
    }
  }, [minElapsed, ready]);

  useEffect(() => {
    if (!exiting) return;
    const finishTimer = window.setTimeout(() => {
      onFinish();
    }, 460);
    return () => window.clearTimeout(finishTimer);
  }, [exiting, onFinish]);

  return (
    <div
      role="presentation"
      className={`app-shell fixed inset-0 z-[100] flex flex-col items-center justify-between overflow-hidden select-none transition-[opacity,transform] duration-[450ms] ease-out ${
        exiting ? 'opacity-0 scale-[1.018] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        backgroundColor: '#093b2c',
        backgroundImage:
          'radial-gradient(circle at 50% 42%, #115f46 0%, #093b2c 52%, #052219 100%)',
        willChange: exiting ? 'opacity, transform' : 'auto',
      }}
    >
      {/* Delicate outer rounded hairline gold frame matching safe areas */}
      <div
        className="splash-frame pointer-events-none absolute inset-x-4 sm:inset-x-6 rounded-[2rem] border"
        style={{
          top: 'var(--safe-top)',
          bottom: 'var(--safe-bottom)',
          borderColor: 'rgba(201, 164, 92, 0.24)',
        }}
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
      <div
        className="splash-credit flex flex-col items-center gap-2"
        style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.5rem)' }}
      >
        <RedFoxMark />
        <p
          className="text-xs sm:text-sm font-ui"
          style={{ color: 'rgba(246, 241, 230, 0.9)' }}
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
