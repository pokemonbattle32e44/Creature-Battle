import React from 'react';

interface DynamaxOverlayProps {
  turnsLeft?: number;
  isGigantamax?: boolean;
  compact?: boolean;
}

/** Swirling red clouds & badge displayed around a Dynamaxed / Gigantamaxed Pokémon. */
export const DynamaxOverlay: React.FC<DynamaxOverlayProps> = ({
  turnsLeft,
  isGigantamax = false,
  compact = false,
}) => (
  <>
    {/* Soft red radial energy aura */}
    <div
      className="pointer-events-none absolute inset-0 rounded-full dynamax-aura-ring z-0"
      aria-hidden="true"
    />

    {/* Floating swirling red Dynamax clouds */}
    <div
      className={`pointer-events-none absolute ${
        compact ? '-top-2 -left-3 w-12 h-5' : '-top-5 -left-6 w-20 h-8'
      } rounded-full bg-gradient-to-r from-red-700/80 via-rose-500/80 to-red-600/75 blur-[3px] dynamax-cloud-left z-20`}
      aria-hidden="true"
    />
    <div
      className={`pointer-events-none absolute ${
        compact ? '-top-1 -right-3 w-11 h-5' : '-top-3 -right-7 w-20 h-7'
      } rounded-full bg-gradient-to-l from-red-700/80 via-rose-500/80 to-fuchsia-600/65 blur-[3px] dynamax-cloud-right z-20`}
      aria-hidden="true"
    />
    {!compact && (
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 rounded-full bg-gradient-to-r from-red-600/60 via-rose-400/70 to-red-600/60 blur-[4px] dynamax-cloud-center z-20"
        aria-hidden="true"
      />
    )}

    {/* Badge */}
    {!compact && (
      <div className="pointer-events-none absolute -top-7 z-30 flex items-center gap-1 bg-red-950/90 border border-rose-400 px-2.5 py-0.5 rounded-full shadow-lg shadow-red-600/60">
        <span className="text-[9px] font-black uppercase tracking-wider text-rose-200">
          {isGigantamax ? 'G-MAX' : 'DYNAMAX'}
          {typeof turnsLeft === 'number' && turnsLeft > 0 ? ` • ${turnsLeft}T` : ''}
        </span>
      </div>
    )}
  </>
);
