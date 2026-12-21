import React, { useState, useEffect } from 'react';
import { Sparkles, CheckCircle2, X } from 'lucide-react';
import { PokemonInstance, PokemonBaseData } from '../types/pokemon';
import { fetchPokemonData, getLevelUpMovesForRange } from '../utils/apiFetcher';
import { createPokemonInstance, calculateStat, getNatureMultiplier } from '../utils/pokemonCalc';
import { getMove } from '../data/movesData';
import { soundEngine } from '../utils/soundEngine';
import { useSpriteStyle, getPokemonDisplaySprite, getPokemonFallbackSprite } from '../utils/spriteStyle';
import confetti from 'canvas-confetti';

interface EvolutionModalProps {
  pokemon: PokemonInstance;
  onCompleteEvolution: (evolvedPokemon: PokemonInstance) => void;
  onCancelEvolution: () => void;
}

export const EvolutionModal: React.FC<EvolutionModalProps> = ({
  pokemon,
  onCompleteEvolution,
  onCancelEvolution,
}) => {
  const { spriteStyle } = useSpriteStyle();
  const [targetBaseData, setTargetBaseData] = useState<PokemonBaseData | null>(null);
  const [stage, setStage] = useState<'intro' | 'glowing' | 'done'>('intro');

  useEffect(() => {
    async function loadEvolutionTarget() {
      let targetId = pokemon.evolution?.targetId;
      if (!targetId) {
        const base = await fetchPokemonData(pokemon.pokedexId);
        if (base?.evolution?.targetId) {
          targetId = base.evolution.targetId;
        }
      }
      if (targetId) {
        const data = await fetchPokemonData(targetId);
        if (data) setTargetBaseData(data);
      }
    }
    loadEvolutionTarget();
  }, [pokemon]);

  const handleStartEvolution = () => {
    soundEngine.playLevelUp();
    setStage('glowing');

    setTimeout(() => {
      if (targetBaseData) {
        soundEngine.playCatchSuccess();
        confetti({ particleCount: 120, spread: 90, origin: { y: 0.5 } });
        setStage('done');
      }
    }, 2500);
  };

  const handleFinish = async () => {
    if (targetBaseData) {
      const evolved = createPokemonInstance(targetBaseData, pokemon.level, pokemon.isShiny);
      // Preserve trainer's Pokémon identity, IVs, EVs, Nature, Tera Type, items & flags
      const nature = pokemon.nature || evolved.nature;
      const ivs = pokemon.ivs || evolved.ivs;
      const evs = pokemon.evs || evolved.evs;
      const newMaxHp = calculateStat(targetBaseData.baseStats.hp, pokemon.level, true, ivs?.hp ?? 31, evs?.hp ?? 0);
      evolved.instanceId = pokemon.instanceId;
      evolved.nature = nature;
      evolved.ivs = ivs;
      evolved.evs = evs;
      evolved.teraType = pokemon.teraType || evolved.teraType;
      evolved.heldItem = pokemon.heldItem;
      evolved.preferMegaForm = false;
      evolved.canDynamax = pokemon.canDynamax;
      evolved.isGigantamax = pokemon.isGigantamax;
      evolved.isTitan = pokemon.isTitan;
      evolved.maxHp = newMaxHp;
      evolved.currentHp = newMaxHp;
      evolved.calculatedStats = {
        hp: newMaxHp,
        atk: calculateStat(targetBaseData.baseStats.atk, pokemon.level, false, ivs?.atk ?? 31, evs?.atk ?? 0, getNatureMultiplier(nature, 'atk')),
        def: calculateStat(targetBaseData.baseStats.def, pokemon.level, false, ivs?.def ?? 31, evs?.def ?? 0, getNatureMultiplier(nature, 'def')),
        spAtk: calculateStat(targetBaseData.baseStats.spAtk, pokemon.level, false, ivs?.spAtk ?? 31, evs?.spAtk ?? 0, getNatureMultiplier(nature, 'spAtk')),
        spDef: calculateStat(targetBaseData.baseStats.spDef, pokemon.level, false, ivs?.spDef ?? 31, evs?.spDef ?? 0, getNatureMultiplier(nature, 'spDef')),
        spd: calculateStat(targetBaseData.baseStats.spd, pokemon.level, false, ivs?.spd ?? 31, evs?.spd ?? 0, getNatureMultiplier(nature, 'spd')),
      };
      evolved.moves = [...pokemon.moves];
      evolved.exp = pokemon.exp;
      evolved.expToNext = pokemon.expToNext;
      evolved.evolutionDeclinedTargetId = undefined;

      // Faithfully learn any evolution move (level 0 in PokéAPI)
      try {
        const evoMoves = await getLevelUpMovesForRange(targetBaseData.id, pokemon.level, pokemon.level, true);
        for (const nm of evoMoves) {
          if (!evolved.moves.some((m) => m.moveId === nm.moveId)) {
            const md = getMove(nm.moveId);
            if (evolved.moves.length < 4) {
              evolved.moves.push({ moveId: nm.moveId, pp: md.pp, maxPp: md.maxPp });
            } else {
              evolved.moves = [...evolved.moves.slice(1), { moveId: nm.moveId, pp: md.pp, maxPp: md.maxPp }];
            }
          }
        }
      } catch {
        // ignore if offline
      }

      onCompleteEvolution(evolved);
    }
  };

  if (!targetBaseData) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl z-50 flex items-center justify-center p-4 select-none">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 text-center shadow-2xl flex flex-col items-center relative overflow-hidden">
        
        {/* Glow Effects */}
        <div className="absolute w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2 z-10">
          <Sparkles className="w-3.5 h-3.5" /> Evolução Pokémon
        </div>

        {stage === 'intro' && (
          <div className="z-10 w-full">
            <h2 className="text-2xl font-black text-white mb-2">
              O que?! {pokemon.displayName} está evoluindo!
            </h2>
            <p className="text-slate-400 text-xs mb-6">
              Seu Pokémon atingiu o nível necessário para evoluir para uma nova forma mais poderosa.
            </p>

            <div className="py-6 flex justify-center items-center">
              <img
                src={getPokemonDisplaySprite(pokemon, 'artwork', spriteStyle)}
                alt={pokemon.displayName}
                data-pokemon-sprite="true"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.currentTarget as HTMLImageElement;
                  const fallback = getPokemonFallbackSprite(pokemon, 'artwork', spriteStyle);
                  if (fallback && target.src !== fallback) {
                    target.src = fallback;
                  }
                }}
                className="w-40 h-40 object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)] animate-pulse"
              />
            </div>

            <div className="flex gap-3 mt-4">
              <button
                onClick={onCancelEvolution}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl border border-slate-700 transition-all"
              >
                Cancelar (Pressionar B)
              </button>
              <button
                onClick={handleStartEvolution}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all"
              >
                Evoluir Agora!
              </button>
            </div>
          </div>
        )}

        {stage === 'glowing' && (
          <div className="z-10 py-8">
            <h2 className="text-xl font-bold text-emerald-400 animate-pulse mb-6">
              A transformação está acontecendo...
            </h2>
            <div className="relative flex justify-center items-center my-6">
              <div className="absolute w-44 h-44 bg-white/30 rounded-full blur-2xl animate-ping"></div>
              <img
                src={getPokemonFallbackSprite(pokemon, 'front', spriteStyle) || pokemon.sprites.front}
                alt={pokemon.displayName}
                data-pokemon-sprite="true"
                referrerPolicy="no-referrer"
                className="w-44 h-44 object-contain brightness-200 animate-spin transition-all duration-1000"
              />
            </div>
          </div>
        )}

        {stage === 'done' && (
          <div className="z-10 w-full animate-fade-in">
            <h2 className="text-2xl font-black text-white mb-1">
              PARABÉNS!
            </h2>
            <p className="text-emerald-400 font-bold text-sm mb-6">
              Seu {pokemon.displayName} evoluiu para <span className="capitalize">{targetBaseData.displayName}</span>!
            </p>

            <div className="py-4 flex justify-center items-center">
              <img
                src={getPokemonDisplaySprite(targetBaseData, 'artwork', spriteStyle)}
                alt={targetBaseData.displayName}
                data-pokemon-sprite="true"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.currentTarget as HTMLImageElement;
                  const fallback = getPokemonFallbackSprite(targetBaseData, 'artwork', spriteStyle);
                  if (fallback && target.src !== fallback) {
                    target.src = fallback;
                  }
                }}
                className="w-48 h-48 object-contain drop-shadow-[0_15px_25px_rgba(0,0,0,0.6)] animate-bounce"
              />
            </div>

            <button
              onClick={handleFinish}
              className="w-full mt-4 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-extrabold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" /> Continuar Jornada
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
