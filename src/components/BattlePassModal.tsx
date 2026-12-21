import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Gem,
  Sparkles,
  Gift,
  CheckCircle2,
  Lock,
  X,
  Coins,
  Swords,
  ChevronRight,
  Flame,
} from 'lucide-react';
import { PokemonInstance } from '../types/pokemon';
import { ITEMS_DATABASE } from '../data/itemsData';
import { MEGA_EVOLUTIONS } from '../data/megaEvolutions';
import { soundEngine } from '../utils/soundEngine';
import { createPokemonInstance, applyMegaEvolution } from '../utils/pokemonCalc';
import { fetchPokemonData } from '../utils/apiFetcher';
import confetti from 'canvas-confetti';

const SABLEYE_ID = 302;
const SABLEYE_SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/302.png';
const MEGA_SABLEYE_SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10066.gif';

export interface BattlePassTier {
  tier: number;
  requiredXp: number;
  title: string;
  isEncounterTier: boolean;
  encounterSpeciesId?: number;
  encounterLevel?: number;
  encounterShinyChance?: number;
  encounterTitle?: string;
  encounterHeldItem?: string;
  isMegaEncounter?: boolean;
  grantKeyStoneIfMissing?: boolean;
  items?: Record<string, number>;
  money?: number;
  badge?: string;
}

const formatShinyChance = (chance: number) =>
  `${(chance * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% Shiny`;

export const BATTLE_PASS_TIERS: BattlePassTier[] = [
  {
    tier: 1,
    requiredXp: 200,
    title: 'Bolsinha do Explorador',
    isEncounterTier: false,
    items: { poke_ball: 3, potion: 2 },
    money: 250,
  },
  {
    tier: 2,
    requiredXp: 450,
    title: 'Primeiros Suprimentos',
    isEncounterTier: false,
    items: { potion: 3 },
    money: 300,
  },
  {
    tier: 3,
    requiredXp: 750,
    title: 'Bolas de Caverna',
    isEncounterTier: false,
    items: { great_ball: 2, antidote: 1 },
    money: 350,
  },
  {
    tier: 4,
    requiredXp: 1100,
    title: 'Encontro com Sableye',
    isEncounterTier: true,
    encounterSpeciesId: SABLEYE_ID,
    encounterLevel: 15,
    encounterShinyChance: 0.005,
    encounterTitle: 'Sableye das Sombras',
    items: { poke_ball: 2 },
  },
  {
    tier: 5,
    requiredXp: 1500,
    title: 'Kit de Recuperação',
    isEncounterTier: false,
    items: { super_potion: 2, revive: 1 },
    money: 500,
  },
  {
    tier: 6,
    requiredXp: 1950,
    title: 'Reserva de Grandes Bolas',
    isEncounterTier: false,
    items: { great_ball: 3 },
    money: 450,
  },
  {
    tier: 7,
    requiredXp: 2450,
    title: 'Doce da Mina',
    isEncounterTier: false,
    items: { rare_candy: 1, full_heal: 2 },
    money: 500,
  },
  {
    tier: 8,
    requiredXp: 3000,
    title: 'Encontro com Sableye Sombrio',
    isEncounterTier: true,
    encounterSpeciesId: SABLEYE_ID,
    encounterLevel: 28,
    encounterShinyChance: 0.008,
    encounterTitle: 'Sableye Sombrio',
    items: { great_ball: 2 },
  },
  {
    tier: 9,
    requiredXp: 3600,
    title: 'Suprimentos Subterrâneos',
    isEncounterTier: false,
    items: { ultra_ball: 2, super_potion: 2 },
    money: 600,
  },
  {
    tier: 10,
    requiredXp: 4250,
    title: 'Marco das Gemas',
    isEncounterTier: false,
    items: { ultra_ball: 3, sitrus_berry: 1 },
    money: 1000,
    badge: '💎 Marco Nível 10',
  },
  {
    tier: 11,
    requiredXp: 4950,
    title: 'Bolsa de Cura',
    isEncounterTier: false,
    items: { hyper_potion: 2, revive: 1 },
    money: 700,
  },
  {
    tier: 12,
    requiredXp: 5700,
    title: 'Encontro com Sableye das Cavernas',
    isEncounterTier: true,
    encounterSpeciesId: SABLEYE_ID,
    encounterLevel: 40,
    encounterShinyChance: 0.01,
    encounterTitle: 'Sableye das Cavernas',
    items: { ultra_ball: 2 },
  },
  {
    tier: 13,
    requiredXp: 6500,
    title: 'Energia de Cristal',
    isEncounterTier: false,
    items: { rare_candy: 1, ether: 2 },
    money: 800,
  },
  {
    tier: 14,
    requiredXp: 7350,
    title: 'Preparação Espectral',
    isEncounterTier: false,
    items: { ultra_ball: 3, hyper_potion: 1 },
    money: 900,
  },
  {
    tier: 15,
    requiredXp: 8250,
    title: 'Aroma Fantasma',
    isEncounterTier: false,
    items: { incense_ghost: 1, sitrus_berry: 1 },
    money: 1200,
  },
  {
    tier: 16,
    requiredXp: 9200,
    title: 'Encontro com Sableye Reluzente',
    isEncounterTier: true,
    encounterSpeciesId: SABLEYE_ID,
    encounterLevel: 55,
    encounterShinyChance: 0.015,
    encounterTitle: 'Sableye Reluzente',
    items: { ultra_ball: 3 },
  },
  {
    tier: 17,
    requiredXp: 10200,
    title: 'Poções das Profundezas',
    isEncounterTier: false,
    items: { max_potion: 2, max_revive: 1 },
    money: 1200,
  },
  {
    tier: 18,
    requiredXp: 11250,
    title: 'Aroma Sombrio',
    isEncounterTier: false,
    items: { rare_candy: 2, incense_dark: 1 },
    money: 1500,
  },
  {
    tier: 19,
    requiredXp: 12350,
    title: 'Véspera do Rubi',
    isEncounterTier: false,
    items: { ultra_ball: 4, elixir: 1 },
    money: 2000,
  },
  {
    tier: 20,
    requiredXp: 13500,
    title: '👑 FINAL: Mega Sableye',
    isEncounterTier: true,
    encounterSpeciesId: SABLEYE_ID,
    encounterLevel: 70,
    encounterShinyChance: 0.02,
    encounterTitle: 'Mega Sableye',
    encounterHeldItem: 'sablenite',
    isMegaEncounter: true,
    money: 3500,
    badge: '👑 Temporada 1',
  },
];

interface BattlePassModalProps {
  currentXp: number;
  claimedTiers: number[];
  pendingEncounters?: PokemonInstance[];
  hasKeyStone?: boolean;
  onClaimTier: (
    tierNum: number,
    rewards: {
      items?: Record<string, number>;
      money?: number;
      encounterInstance?: PokemonInstance;
      grantKeyStoneIfMissing?: boolean;
    }
  ) => void;
  onLaunchEncounter?: (index: number) => void;
  onStartSpecialEncounter?: (wildInstance: PokemonInstance) => void;
  onClose: () => void;
}

export const BattlePassModal: React.FC<BattlePassModalProps> = ({
  currentXp = 0,
  claimedTiers = [],
  pendingEncounters = [],
  hasKeyStone = false,
  onClaimTier,
  onLaunchEncounter,
  onStartSpecialEncounter,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'rewards' | 'encounters'>('rewards');
  const [encounterBanner, setEncounterBanner] = useState<string | null>(null);
  const [claimingTier, setClaimingTier] = useState<number | null>(null);

  // Lock background lobby scroll while the Battle Pass modal is open
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  let currentTier = 0;
  for (const t of BATTLE_PASS_TIERS) {
    if (currentXp >= t.requiredXp) {
      currentTier = t.tier;
    } else {
      break;
    }
  }

  const nextTierConfig = BATTLE_PASS_TIERS.find((t) => t.tier === currentTier + 1);
  const prevXp = currentTier > 0 ? BATTLE_PASS_TIERS[currentTier - 1].requiredXp : 0;
  const nextXp = nextTierConfig ? nextTierConfig.requiredXp : BATTLE_PASS_TIERS[BATTLE_PASS_TIERS.length - 1].requiredXp;
  const progressPercent = nextTierConfig
    ? Math.min(100, Math.max(0, Math.round(((currentXp - prevXp) / (nextXp - prevXp)) * 100)))
    : 100;

  const handleClaim = async (tier: BattlePassTier) => {
    if (claimingTier !== null) return;
    setClaimingTier(tier.tier);
    try {
      soundEngine.playLevelUp();
      confetti({
        particleCount: tier.isMegaEncounter ? 90 : 45,
        spread: tier.isMegaEncounter ? 80 : 55,
        origin: { y: 0.6 },
        colors: tier.isMegaEncounter ? ['#c084fc', '#f43f5e', '#fbbf24'] : ['#a855f7', '#e879f9', '#fb7185'],
      });

      let encounterInstance: PokemonInstance | undefined;

      if (tier.isEncounterTier) {
        const speciesId = tier.encounterSpeciesId || SABLEYE_ID;
        const baseData = await fetchPokemonData(speciesId);
        if (baseData) {
          const isShiny = Math.random() < (tier.encounterShinyChance ?? 0.005);
          encounterInstance = createPokemonInstance(baseData, tier.encounterLevel || 20, isShiny);
          if (tier.encounterHeldItem) {
            encounterInstance.heldItem = tier.encounterHeldItem;
          }

          if (tier.isMegaEncounter && MEGA_EVOLUTIONS['sableye-mega']) {
            encounterInstance = applyMegaEvolution(encounterInstance, MEGA_EVOLUTIONS['sableye-mega']);
            encounterInstance.displayName = isShiny ? 'Mega Sableye Shiny' : 'Mega Sableye';
            encounterInstance.uncatchable = true;
            encounterInstance.dropItemOnDefeat = 'sablenite';
            encounterInstance.grantKeyStoneOnDefeat = true;
            encounterInstance.megaTurnsLeft = 5;
          } else {
            encounterInstance.displayName = tier.encounterTitle || (isShiny ? 'Sableye Shiny' : 'Sableye');
          }

          if (isShiny) {
            soundEngine.playShinyAppear();
          }
        }
      }

      onClaimTier(tier.tier, {
        items: tier.items,
        money: tier.money,
        encounterInstance,
        grantKeyStoneIfMissing: tier.grantKeyStoneIfMissing,
      });

      if (encounterInstance) {
        setEncounterBanner(`${encounterInstance.displayName} enviado para a aba "Encontros"!`);
        setTimeout(() => setEncounterBanner(null), 5000);
      }
    } finally {
      setClaimingTier(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-2.5 sm:p-5 overflow-hidden overscroll-none">
      <div className="bg-slate-900 border border-purple-500/35 rounded-3xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl flex flex-col max-h-[92dvh] sm:max-h-[92vh] overflow-hidden text-slate-100 relative">
        {/* Background crystal ambient glows */}
        <div className="absolute -top-12 -right-12 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-72 h-72 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 relative">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 via-fuchsia-600 to-rose-600 flex items-center justify-center shadow-lg shadow-purple-500/25 text-white shrink-0">
              <Gem className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Passe de Batalha: Edição Sableye
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 uppercase">
                  Temporada 1
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Acumule <span className="text-purple-300 font-bold">XP de Batalha</span> para liberar encontros raros com Sableye, pequenas recompensas e o confronto final com <span className="text-rose-300 font-bold">Mega Sableye</span>!
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Current Level Status Card */}
        <div className="my-4 p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-purple-950/40 border border-purple-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 relative">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div className="w-14 h-14 rounded-2xl bg-purple-500/20 border-2 border-purple-400 flex flex-col items-center justify-center shrink-0">
              <span className="text-[10px] font-bold uppercase text-purple-300">Nível</span>
              <span className="text-2xl font-black text-white leading-none">{currentTier}</span>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-400">Progresso do Passe</div>
              <div className="text-base font-black text-purple-300">
                {currentXp} <span className="text-xs font-normal text-slate-400">XP Total de Batalha</span>
              </div>
            </div>
          </div>

          {/* XP Bar */}
          <div className="flex-1 w-full max-w-md">
            <div className="flex justify-between text-xs font-bold mb-1.5">
              <span className="text-slate-400">
                {nextTierConfig ? `Para o Nível ${nextTierConfig.tier}:` : 'Passe Completo!'}
              </span>
              <span className="text-purple-300">
                {nextTierConfig ? `${currentXp} / ${nextTierConfig.requiredXp} XP` : 'MAX'}
              </span>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700 p-0.5">
              <div
                className="h-full bg-gradient-to-r from-purple-500 via-fuchsia-400 to-rose-400 rounded-full transition-all duration-500 shadow-sm shadow-purple-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <img
            src={MEGA_SABLEYE_SPRITE}
            alt="Mega Sableye"
            className="hidden sm:block w-14 h-14 object-contain drop-shadow-[0_0_12px_rgba(244,63,94,0.45)] shrink-0"
          />
        </div>

        {/* Tabs: Recompensas / Encontros */}
        <div className="flex items-center gap-2 mb-3 flex-wrap relative">
          <button
            onClick={() => {
              soundEngine.playClick();
              setActiveTab('rewards');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all border ${
              activeTab === 'rewards'
                ? 'bg-purple-500 text-white border-purple-400 shadow-md shadow-purple-500/25'
                : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Trophy className="w-4 h-4" />
            Recompensas
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setActiveTab('encounters');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all border ${
              activeTab === 'encounters'
                ? 'bg-rose-500 text-white border-rose-400 shadow-md shadow-rose-500/25'
                : pendingEncounters.length > 0
                ? 'bg-rose-950/40 text-rose-200 border-rose-500/50 hover:bg-rose-900/40'
                : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Encontros ({pendingEncounters.length})
          </button>
          {encounterBanner && (
            <button
              onClick={() => setActiveTab('encounters')}
              className="ml-auto text-[11px] font-bold text-rose-200 bg-rose-500/15 border border-rose-500/40 px-3 py-1.5 rounded-xl flex items-center gap-1.5 hover:bg-rose-500/25 transition-all"
            >
              <span>{encounterBanner}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Content Area */}
        {activeTab === 'encounters' ? (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y pr-1 space-y-3 custom-scrollbar relative">
            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-purple-500/25 text-xs text-slate-300 flex items-center gap-2.5">
              <Swords className="w-4 h-4 text-purple-300 shrink-0" />
              <span>
                Os encontros resgatados no passe ficam guardados aqui. Inicie <strong className="text-purple-200">um de cada vez</strong> para batalhar e capturar o Pokémon!
              </span>
            </div>

            {pendingEncounters.length === 0 ? (
              <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-slate-800 bg-slate-950/40">
                <Flame className="w-10 h-10 text-slate-700 mx-auto mb-2" />
                <div className="text-sm font-bold text-slate-400">Nenhum encontro pendente no momento</div>
                <div className="text-xs text-slate-500 mt-1">
                  Resgate uma recompensa de encontro com Sableye na aba Recompensas para liberá-lo aqui.
                </div>
              </div>
            ) : (
              pendingEncounters.map((pkmn, idx) => {
                const isNext = idx === 0;
                const spriteUrl =
                  pkmn.sprites?.animatedFront ||
                  pkmn.sprites?.front ||
                  (pkmn.isShiny
                    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${pkmn.pokedexId}.png`
                    : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pkmn.pokedexId}.png`);

                return (
                  <div
                    key={pkmn.instanceId || `${pkmn.pokedexId}-${idx}`}
                    className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 transition-all ${
                      isNext
                        ? pkmn.isMega
                          ? 'bg-gradient-to-r from-rose-950/45 via-slate-900 to-purple-950/45 border-rose-500/70 shadow-lg shadow-rose-500/15'
                          : 'bg-gradient-to-r from-purple-950/40 via-slate-900 to-fuchsia-950/30 border-purple-500/70 shadow-lg shadow-purple-500/10'
                        : 'bg-slate-950/70 border-slate-800 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                      <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center relative shrink-0">
                        <img
                          src={spriteUrl}
                          alt={pkmn.displayName}
                          data-pokemon-sprite="true"
                          className="w-14 h-14 object-contain"
                        />
                        {pkmn.isShiny && (
                          <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[9px] font-black px-1.5 py-0.5 rounded-full shadow">
                            SHINY
                          </span>
                        )}
                        {pkmn.isMega && (
                          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 bg-rose-500 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full shadow whitespace-nowrap">
                            MEGA
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-black text-white">{pkmn.displayName}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-200 border border-purple-500/40">
                            Nv. {pkmn.level}
                          </span>
                          {!isNext && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                              Na fila (#{idx + 1})
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          HP: <span className="text-slate-200 font-bold">{pkmn.maxHp ?? pkmn.calculatedStats?.hp ?? 0}</span> •{' '}
                          {pkmn.uncatchable || pkmn.isMega
                            ? 'Incapturável! Desvia de Pokébolas — derrote-o para ganhar a Sablenite.'
                            : pkmn.isShiny
                            ? '✨ Variante Shiny raríssima!'
                            : 'Pronto para batalha e captura.'}
                        </div>
                      </div>
                    </div>

                    <div className="w-full sm:w-auto flex justify-end shrink-0">
                      <button
                        disabled={!isNext}
                        onClick={() => {
                          soundEngine.playClick();
                          if (onLaunchEncounter) {
                            onLaunchEncounter(idx);
                          } else if (onStartSpecialEncounter) {
                            onStartSpecialEncounter(pkmn);
                          }
                        }}
                        className={`w-full sm:w-auto px-5 py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all ${
                          isNext
                            ? 'bg-gradient-to-r from-purple-500 to-rose-500 hover:from-purple-400 hover:to-rose-400 text-white shadow-lg shadow-purple-500/25 active:scale-95'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Swords className="w-4 h-4" />
                        {isNext ? 'Iniciar Encontro' : 'Aguardando anterior'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* Tiers List */
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y pr-1 space-y-2.5 custom-scrollbar relative">
            {BATTLE_PASS_TIERS.map((tier) => {
              const isUnlocked = currentXp >= tier.requiredXp;
              const isClaimed = claimedTiers.includes(tier.tier);
              const canClaim = isUnlocked && !isClaimed;
              const isFinalTier = Boolean(tier.isMegaEncounter);

              return (
                <div
                  key={tier.tier}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row items-center justify-between gap-3 ${
                    isClaimed
                      ? 'bg-slate-950/60 border-slate-800/80 opacity-70'
                      : isFinalTier && canClaim
                      ? 'bg-gradient-to-r from-rose-950/55 via-slate-900 to-purple-950/55 border-rose-400 shadow-lg shadow-rose-500/20'
                      : canClaim
                      ? 'bg-gradient-to-r from-purple-950/45 via-slate-900 to-fuchsia-950/35 border-purple-400 shadow-lg shadow-purple-500/15'
                      : isFinalTier
                      ? 'bg-gradient-to-r from-rose-950/25 via-slate-950 to-purple-950/25 border-rose-500/40'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  {/* Left: Tier badge & info */}
                  <div className="flex items-center gap-3.5 w-full sm:w-auto">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-sm shrink-0 border ${
                        isClaimed
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : isFinalTier
                          ? 'bg-gradient-to-br from-rose-500 to-purple-600 text-white border-rose-300 shadow-md shadow-rose-500/25'
                          : isUnlocked
                          ? 'bg-purple-500 text-white border-purple-300 shadow-md shadow-purple-500/20'
                          : 'bg-slate-800 text-slate-500 border-slate-700'
                      }`}
                    >
                      {isClaimed ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                      ) : (
                        tier.tier
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-white flex items-center gap-1.5">
                          {tier.title}
                        </span>
                        {tier.badge && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200 border border-purple-500/35">
                            {tier.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Requer <span className="text-purple-300 font-bold">{tier.requiredXp} XP</span> de Batalha
                      </div>
                    </div>
                  </div>

                  {/* Center: Reward preview */}
                  <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-start sm:justify-center">
                    {tier.isEncounterTier && (
                      <div
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-bold ${
                          isFinalTier
                            ? 'bg-rose-500/15 border-rose-500/45 text-rose-200'
                            : 'bg-purple-500/15 border-purple-500/40 text-purple-200'
                        }`}
                      >
                        <img
                          src={isFinalTier ? MEGA_SABLEYE_SPRITE : SABLEYE_SPRITE}
                          alt={isFinalTier ? 'Mega Sableye' : 'Sableye'}
                          className="w-7 h-7 object-contain"
                        />
                        <span>
                          {isFinalTier ? 'Mega Sableye (Chefe)' : 'Sableye'} Nv.{tier.encounterLevel}
                        </span>
                        <span className="text-[10px] text-amber-300 font-semibold">
                          ({formatShinyChance(tier.encounterShinyChance ?? 0.005)})
                        </span>
                      </div>
                    )}
                    {isFinalTier && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-950/60 border border-rose-500/45 text-[11px] text-rose-200 font-bold">
                        {ITEMS_DATABASE['sablenite']?.sprite && (
                          <img
                            src={ITEMS_DATABASE['sablenite'].sprite}
                            alt="Sablenite"
                            className="w-4 h-4 object-contain"
                          />
                        )}
                        <span>Sablenite ao derrotar (incapturável)</span>
                      </div>
                    )}
                    {isFinalTier && !hasKeyStone && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-950/60 border border-purple-500/40 text-[11px] text-purple-200 font-semibold">
                        {ITEMS_DATABASE['key_stone']?.sprite && (
                          <img
                            src={ITEMS_DATABASE['key_stone'].sprite}
                            alt="Mega Bracelete"
                            className="w-4 h-4 object-contain"
                          />
                        )}
                        <span>+Mega Bracelete ao derrotar</span>
                      </div>
                    )}

                    {tier.items &&
                      Object.entries(tier.items).map(([itemId, qty]) => {
                        const itemMeta = ITEMS_DATABASE[itemId];
                        return (
                          <div
                            key={itemId}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 font-medium"
                          >
                            {itemMeta?.sprite && (
                              <img src={itemMeta.sprite} alt={itemMeta.name} className="w-4 h-4 object-contain" />
                            )}
                            <span>
                              {qty}x {itemMeta?.name || itemId}
                            </span>
                          </div>
                        );
                      })}

                    {tier.grantKeyStoneIfMissing && !hasKeyStone && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-950/50 border border-rose-500/35 text-xs text-rose-200 font-medium">
                        {ITEMS_DATABASE['key_stone']?.sprite && (
                          <img
                            src={ITEMS_DATABASE['key_stone'].sprite}
                            alt="Key Stone"
                            className="w-4 h-4 object-contain"
                          />
                        )}
                        <span>1x Mega Bracelete</span>
                      </div>
                    )}

                    {tier.money && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-950/40 border border-emerald-800/40 text-xs text-emerald-400 font-bold">
                        <Coins className="w-3.5 h-3.5" />
                        <span>+₽{tier.money.toLocaleString('pt-BR')}</span>
                      </div>
                    )}
                  </div>

                  {/* Right: Claim Action Button */}
                  <div className="w-full sm:w-auto flex justify-end shrink-0">
                    {isClaimed ? (
                      <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Resgatado
                      </span>
                    ) : canClaim ? (
                      <button
                        disabled={claimingTier !== null}
                        onClick={() => handleClaim(tier)}
                        className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-purple-500 to-rose-500 hover:from-purple-400 hover:to-rose-400 text-white font-black text-xs rounded-xl shadow-lg shadow-purple-500/25 active:scale-95 transition-all flex items-center justify-center gap-1.5 disabled:opacity-60"
                      >
                        <Gift className="w-4 h-4" />
                        {claimingTier === tier.tier ? 'Resgatando...' : 'Resgatar Recompensa'}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                        <Lock className="w-4 h-4" /> Bloqueado ({tier.requiredXp - currentXp} XP restantes)
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400 relative">
          <div>
            Ganhe XP vencendo batalhas selvagens (<span className="text-purple-300 font-bold">+100 XP</span>), PvP, Reides e missões!
          </div>
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
