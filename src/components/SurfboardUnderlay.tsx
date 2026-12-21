import React from 'react';

interface SurfboardUnderlayProps {
  className?: string;
}

export const SurfboardUnderlay: React.FC<SurfboardUnderlayProps> = ({ className = 'w-28 h-8' }) => {
  return (
    <svg
      viewBox="0 0 160 44"
      className={`pointer-events-none select-none drop-shadow-[0_6px_10px_rgba(6,182,212,0.45)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="surfBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="32%" stopColor="#38bdf8" />
          <stop offset="68%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="surfWaterGlow" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
          <stop offset="50%" stopColor="#67e8f9" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Subtle ocean foam / wave ripple */}
      <ellipse cx="80" cy="34" rx="74" ry="8" fill="url(#surfWaterGlow)" />
      {/* Board bottom thickness / rail */}
      <path
        d="M8,24 C20,38 56,41 80,41 C116,41 146,35 154,23 C146,29 116,35 80,35 C52,35 24,31 8,24 Z"
        fill="#0e7490"
      />
      {/* Main surfboard deck */}
      <path
        d="M6,21 C18,8 54,5 86,6 C122,7 148,13 155,21 C146,30 116,35 80,35 C48,35 18,30 6,21 Z"
        fill="url(#surfBodyGrad)"
        stroke="#e0f2fe"
        strokeWidth="1.8"
      />
      {/* Center racing stripe */}
      <path
        d="M14,20.5 C46,16 112,16.5 148,20.5 C112,23.5 46,23.5 14,20.5 Z"
        fill="#ffffff"
        fillOpacity="0.88"
      />
      {/* Electric accent chevron */}
      <path
        d="M108,14 L120,20.5 L108,27 L114,20.5 Z"
        fill="#ef4444"
        fillOpacity="0.85"
      />
      {/* Gloss highlight */}
      <path
        d="M28,13 C55,9 98,9.5 128,13.5"
        stroke="#ffffff"
        strokeOpacity="0.55"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
};
