import React from 'react';
import { Crown, Sparkles, Flame, Star, Orbit, Hourglass } from 'lucide-react';
import { getPokemonClassification } from '../data/nationalPokedex';

interface RarityBadgeProps {
  pokedexId?: number;
  isRestricted?: boolean;
  isPseudoLegendary?: boolean;
  isMythical?: boolean;
  isUltraBeast?: boolean;
  isParadox?: boolean;
  isShiny?: boolean;
  size?: 'sm' | 'md';
}

export const RarityBadge: React.FC<RarityBadgeProps> = ({
  pokedexId,
  isRestricted,
  isPseudoLegendary,
  isMythical,
  isUltraBeast,
  isParadox,
  isShiny,
  size = 'md',
}) => {
  // Always override with authoritative classification for official Pokémon (#1..#1025)
  // so old cached saves never misclassify Pseudo-Legendaries, Ultra Beasts, or Paradox as "LENDÁRIO"
  let showLegendary = false;
  let showMythical = false;
  let showPseudo = false;
  let showUltraBeast = false;
  let showParadox = false;

  if (typeof pokedexId === 'number' && pokedexId >= 1 && pokedexId <= 1025) {
    const cls = getPokemonClassification(pokedexId);
    showLegendary = cls.isLegendary;
    showMythical = cls.isMythical;
    showPseudo = cls.isPseudoLegendary;
    showUltraBeast = cls.isUltraBeast;
    showParadox = cls.isParadox;
  } else {
    showMythical = !!isMythical;
    showPseudo = !!isPseudoLegendary;
    showUltraBeast = !!isUltraBeast;
    showParadox = !!isParadox;
    showLegendary = !!isRestricted && !showMythical && !showPseudo && !showUltraBeast && !showParadox;
  }

  if (!showLegendary && !showMythical && !showPseudo && !showUltraBeast && !showParadox && !isShiny) {
    return null;
  }

  const textSize = size === 'sm' ? 'text-[9px] px-1.5 py-0.2' : 'text-[10px] px-2 py-0.5';

  return (
    <div className="inline-flex items-center gap-1 flex-wrap">
      {showLegendary && (
        <span className={`bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black rounded-full shadow-md border border-amber-200 flex items-center gap-1 ${textSize}`}>
          <Crown className={size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
          LENDÁRIO
        </span>
      )}
      {showMythical && (
        <span className={`bg-gradient-to-r from-fuchsia-500 to-pink-500 text-white font-black rounded-full shadow-md border border-fuchsia-200 flex items-center gap-1 ${textSize}`}>
          <Star className={size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
          MÍTICO
        </span>
      )}
      {showPseudo && !showLegendary && !showMythical && (
        <span className={`bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black rounded-full shadow-md border border-purple-300 flex items-center gap-1 ${textSize}`}>
          <Flame className={size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
          PSEUDO
        </span>
      )}
      {showUltraBeast && !showLegendary && !showMythical && (
        <span className={`bg-gradient-to-r from-cyan-600 to-blue-700 text-white font-black rounded-full shadow-md border border-cyan-300 flex items-center gap-1 ${textSize}`}>
          <Orbit className={size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
          ULTRA BEAST
        </span>
      )}
      {showParadox && !showLegendary && !showMythical && (
        <span className={`bg-gradient-to-r from-rose-600 to-orange-600 text-white font-black rounded-full shadow-md border border-rose-300 flex items-center gap-1 ${textSize}`}>
          <Hourglass className={size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
          PARADOX
        </span>
      )}
      {isShiny && (
        <span className={`bg-gradient-to-r from-yellow-300 via-amber-300 to-emerald-300 text-slate-950 font-black rounded-full shadow-md border border-yellow-100 flex items-center gap-1 ${textSize}`}>
          <Sparkles className={size === 'sm' ? 'w-2.5 h-2.5 text-amber-700' : 'w-3 h-3 text-amber-700'} />
          SHINY
        </span>
      )}
    </div>
  );
};
