import React from 'react';
import { Sparkles, Flame } from 'lucide-react';

export interface TransformationEvent {
  type: 'mega' | 'dynamax' | 'gigantamax';
  pokemonName: string;
  spriteUrl?: string;
}

interface TransformationOverlayProps {
  event: TransformationEvent | null;
}

export const TransformationOverlay: React.FC<TransformationOverlayProps> = ({ event }) => {
  if (!event) return null;

  const isMega = event.type === 'mega';
  const isGmax = event.type === 'gigantamax';

  return (
    <div
      className={`fixed inset-0 z-[70] pointer-events-none flex items-center justify-center overflow-hidden ${
        isMega ? 'bg-fuchsia-950/60' : 'bg-rose-950/65'
      } backdrop-blur-[2px] animate-transform-fade`}
    >
      {/* Expanding shockwave rings */}
      {isMega ? (
        <>
          <div className="absolute w-44 h-44 rounded-full border-4 border-cyan-300/90 animate-mega-ring" />
          <div
            className="absolute w-44 h-44 rounded-full border-4 border-fuchsia-400/90 animate-mega-ring"
            style={{ animationDelay: '0.16s' }}
          />
          <div
            className="absolute w-44 h-44 rounded-full border-4 border-amber-300/80 animate-mega-ring"
            style={{ animationDelay: '0.32s' }}
          />
          {/* Rainbow conic DNA vortex */}
          <div className="absolute w-[520px] h-[520px] rounded-full opacity-45 animate-mega-spin bg-[conic-gradient(from_0deg,#ec4899,#a855f7,#3b82f6,#06b6d4,#eab308,#ec4899)] blur-xl" />
          {/* Flash */}
          <div className="absolute inset-0 bg-white animate-transform-flash" />
        </>
      ) : (
        <>
          <div className="absolute w-52 h-52 rounded-full border-4 border-rose-500/90 animate-dynamax-ring" />
          <div
            className="absolute w-52 h-52 rounded-full border-4 border-red-400/80 animate-dynamax-ring"
            style={{ animationDelay: '0.18s' }}
          />
          {/* Swirling crimson energy vortex */}
          <div className="absolute w-[560px] h-[560px] rounded-full opacity-55 animate-dynamax-vortex bg-[radial-gradient(circle,rgba(244,63,94,0.8)_0%,rgba(190,18,60,0.45)_38%,rgba(127,29,29,0.2)_65%,transparent_80%)] blur-lg" />
          {/* Expanding red cloud puffs */}
          <div className="absolute -left-16 bottom-1/3 w-72 h-28 rounded-full bg-rose-600/50 blur-2xl animate-dynamax-cloud-surge-left" />
          <div className="absolute -right-16 top-1/3 w-72 h-28 rounded-full bg-red-600/50 blur-2xl animate-dynamax-cloud-surge-right" />
          <div className="absolute inset-0 bg-rose-400 animate-transform-flash" />
        </>
      )}

      {/* Center Stage */}
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        {event.spriteUrl && (
          <div className="relative mb-3">
            <img
              src={event.spriteUrl}
              alt={event.pokemonName}
              data-pokemon-sprite="true"
              referrerPolicy="no-referrer"
              className={`w-36 h-36 sm:w-44 sm:h-44 object-contain ${
                isMega
                  ? 'animate-mega-sprite-pop drop-shadow-[0_0_28px_rgba(232,121,249,0.95)]'
                  : 'animate-dynamax-sprite-grow drop-shadow-[0_0_32px_rgba(244,63,94,0.95)]'
              }`}
            />
          </div>
        )}

        <div
          className={`inline-flex items-center gap-2 px-5 py-1.5 rounded-full text-xs sm:text-sm font-black uppercase tracking-[0.22em] border shadow-2xl mb-2 ${
            isMega
              ? 'bg-gradient-to-r from-cyan-500 via-fuchsia-500 to-amber-400 text-slate-950 border-white/80'
              : 'bg-gradient-to-r from-rose-700 via-red-600 to-rose-700 text-white border-rose-300/80'
          }`}
        >
          {isMega ? <Sparkles className="w-4 h-4" /> : <Flame className="w-4 h-4" />}
          {isMega ? 'Mega Evolução!' : isGmax ? 'Gigantamax!' : 'Dynamax!'}
        </div>

        <h2
          className={`text-2xl sm:text-4xl font-black capitalize tracking-tight drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)] ${
            isMega ? 'text-white' : 'text-rose-100'
          }`}
        >
          {event.pokemonName}
        </h2>
      </div>
    </div>
  );
};
