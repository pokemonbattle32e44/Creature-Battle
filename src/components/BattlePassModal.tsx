import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Zap,
  Sparkles,
  Gift,
  CheckCircle2,
  Lock,
  X,
  Coins,
  Swords,
  ChevronRight,
  Waves,
} from 'lucide-react';
import { PokemonInstance } from '../types/pokemon';
import { ITEMS_DATABASE } from '../data/itemsData';
import { soundEngine } from '../utils/soundEngine';
import { createPokemonInstance } from '../utils/pokemonCalc';
import { fetchPokemonData } from '../utils/apiFetcher';
import {
  useSpriteStyle,
  getPokemonDisplaySprite,
  getPokemonFallbackSprite,
  shouldShowSurfboardOverlay,
  SURFING_PIKACHU_PIXEL_FRONT,
  SURFING_PIKACHU_PIXEL_BACK,
} from '../utils/spriteStyle';
import { SurfboardUnderlay } from './SurfboardUnderlay';
import confetti from 'canvas-confetti';

const PIKACHU_ID = 25;

export interface BattlePassTier {
  tier: number;
  requiredXp: number;
  title: string;
  isEncounterTier: boolean;
  encounterSpeciesId?: number;
  encounterLevel?: number;
  encounterShinyChance?: number;
  encounterTitle?: string;
  isSurfingPikachu?: boolean;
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
    title: 'Pacotinho do Ketchup',
    isEncounterTier: false,
    items: { poke_ball: 2, potion: 1 },
    money: 120,
  },
  {
    tier: 2,
    requiredXp: 450,
    title: 'Troco do Lanche',
    isEncounterTier: false,
    items: { antidote: 1, poke_ball: 1 },
    money: 150,
  },
  {
    tier: 3,
    requiredXp: 750,
    title: 'Bola de Repouso',
    isEncounterTier: false,
    items: { awakening: 1, poke_ball: 2 },
    money: 180,
  },
  {
    tier: 4,
    requiredXp: 1100,
    title: 'Encontro com Pikachu Curioso',
    isEncounterTier: true,
    encounterSpeciesId: PIKACHU_ID,
    encounterLevel: 10,
    encounterShinyChance: 0.005,
    encounterTitle: 'Pikachu',
    items: { poke_ball: 2 },
  },
  {
    tier: 5,
    requiredXp: 1500,
    title: 'Choque de Cafezinho',
    isEncounterTier: false,
    items: { paralyze_heal: 2, potion: 2 },
    money: 220,
  },
  {
    tier: 6,
    requiredXp: 1950,
    title: 'Kit Contra Queimadura Solar',
    isEncounterTier: false,
    items: { burn_heal: 2, repel: 1 },
    money: 250,
  },
  {
    tier: 7,
    requiredXp: 2450,
    title: 'Mochila de Praia Furada',
    isEncounterTier: false,
    items: { great_ball: 2, ice_heal: 1 },
    money: 280,
  },
  {
    tier: 8,
    requiredXp: 3000,
    title: 'Encontro com Pikachu Elétrico',
    isEncounterTier: true,
    encounterSpeciesId: PIKACHU_ID,
    encounterLevel: 22,
    encounterShinyChance: 0.008,
    encounterTitle: 'Pikachu',
    items: { great_ball: 2 },
  },
  {
    tier: 9,
    requiredXp: 3600,
    title: 'Frutinha Esquecida na Areia',
    isEncounterTier: false,
    items: { sitrus_berry: 1, super_potion: 1 },
    money: 350,
  },
  {
    tier: 10,
    requiredXp: 4250,
    title: 'Marco da Bochecha Vermelha',
    isEncounterTier: false,
    items: { great_ball: 3, full_heal: 1 },
    money: 500,
    badge: '⚡ Marco Nível 10',
  },
  {
    tier: 11,
    requiredXp: 4950,
    title: 'Baldinho de Moedas',
    isEncounterTier: false,
    items: { repel: 2, revive: 1 },
    money: 420,
  },
  {
    tier: 12,
    requiredXp: 5700,
    title: 'Encontro com Pikachu da Orla',
    isEncounterTier: true,
    encounterSpeciesId: PIKACHU_ID,
    encounterLevel: 35,
    encounterShinyChance: 0.01,
    encounterTitle: 'Pikachu',
    items: { ultra_ball: 1 },
  },
  {
    tier: 13,
    requiredXp: 6500,
    title: 'Doce Derrubado no Mar',
    isEncounterTier: false,
    items: { rare_candy: 1, ether: 1 },
    money: 450,
  },
  {
    tier: 14,
    requiredXp: 7350,
    title: 'Brisa da Piscina',
    isEncounterTier: false,
    items: { ultra_ball: 2, hyper_potion: 1 },
    money: 550,
  },
  {
    tier: 15,
    requiredXp: 8250,
    title: 'Aroma de Choque Marinho',
    isEncounterTier: false,
    items: { incense_electric: 1, sitrus_berry: 1 },
    money: 700,
  },
  {
    tier: 16,
    requiredXp: 9200,
    title: 'Encontro com Pikachu Faiscante',
    isEncounterTier: true,
    encounterSpeciesId: PIKACHU_ID,
    encounterLevel: 48,
    encounterShinyChance: 0.015,
    encounterTitle: 'Pikachu',
    items: { ultra_ball: 2 },
  },
  {
    tier: 17,
    requiredXp: 10200,
    title: 'Protetor Solar Extra',
    isEncounterTier: false,
    items: { max_potion: 1, incense_water: 1 },
    money: 777,
  },
  {
    tier: 18,
    requiredXp: 11250,
    title: 'Toalha Encharcada',
    isEncounterTier: false,
    items: { rare_candy: 1, max_revive: 1 },
    money: 900,
  },
  {
    tier: 19,
    requiredXp: 12350,
    title: 'Véspera da Onda Gigante',
    isEncounterTier: false,
    items: { ultra_ball: 3, elixir: 1 },
    money: 1200,
  },
  {
    tier: 20,
    requiredXp: 13500,
    title: '🏄 FINAL: Pikachu Surfista',
    isEncounterTier: true,
    encounterSpeciesId: PIKACHU_ID,
    encounterLevel: 60,
    encounterShinyChance: 0.02,
    encounterTitle: 'Pikachu Surfista',
    isSurfingPikachu: true,
    money: 2500,
    badge: '🌊 Temporada 1',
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
  onClaimTier,
  onLaunchEncounter,
  onStartSpecialEncounter,
  onClose,
}) => {
  const { spriteStyle } = useSpriteStyle();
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

  const normalPikachuPreviewCarrier = { pokedexId: PIKACHU_ID, isShiny: false, isSurfingPikachu: false, sprites: {} };
  const surfingPikachuPreviewCarrier = { pokedexId: PIKACHU_ID, isShiny: false, isSurfingPikachu: true, sprites: {} };

  const handleClaim = async (tier: BattlePassTier) => {
    if (claimingTier !== null) return;
    setClaimingTier(tier.tier);
    try {
      soundEngine.playLevelUp();
      confetti({
        particleCount: tier.isSurfingPikachu ? 95 : 45,
        spread: tier.isSurfingPikachu ? 85 : 55,
        origin: { y: 0.6 },
        colors: tier.isSurfingPikachu ? ['#facc15', '#38bdf8', '#22d3ee', '#fef08a'] : ['#facc15', '#f59e0b', '#38bdf8'],
      });

      let encounterInstance: PokemonInstance | undefined;

      if (tier.isEncounterTier) {
        const speciesId = tier.encounterSpeciesId || PIKACHU_ID;
        const baseData = await fetchPokemonData(speciesId);
        if (baseData) {
          const isShiny = Math.random() < (tier.encounterShinyChance ?? 0.005);
          encounterInstance = createPokemonInstance(baseData, tier.encounterLevel || 15, isShiny);

          if (tier.isSurfingPikachu) {
            encounterInstance.isSurfingPikachu = true;
            encounterInstance.displayName = isShiny ? 'Pikachu Surfista Shiny' : 'Pikachu Surfista';
            encounterInstance.sprites = {
              ...encounterInstance.sprites,
              front: SURFING_PIKACHU_PIXEL_FRONT,
              back: SURFING_PIKACHU_PIXEL_BACK,
            };

            // Guarantee Surfing Pikachu knows Surf!
            const alreadyKnowsSurf = encounterInstance.moves.some((m) => m.moveId === 'surf');
            if (!alreadyKnowsSurf) {
              const surfMove = { moveId: 'surf', pp: 15, maxPp: 15 };
              if (encounterInstance.moves.length >= 4) {
                encounterInstance.moves = [...encounterInstance.moves.slice(0, 3), surfMove];
              } else {
                encounterInstance.moves = [...encounterInstance.moves, surfMove];
              }
            }
          } else {
            encounterInstance.displayName = isShiny ? 'Pikachu Shiny' : (tier.encounterTitle || 'Pikachu');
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
      <div className="bg-slate-900 border border-amber-400/40 rounded-3xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl flex flex-col max-h-[92dvh] sm:max-h-[92vh] overflow-hidden text-slate-100 relative">
        {/* Ambient golden & ocean glows */}
        <div className="absolute -top-12 -right-12 w-96 h-96 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-72 h-72 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 relative">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-400 via-amber-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-amber-500/25 text-slate-950 shrink-0">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Passe de Batalha: Edição Pikachu
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 uppercase">
                  Temporada 1
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Acumule <span className="text-amber-300 font-bold">XP de Batalha</span> para encontros com Pikachu, recompensas bobas e no final um encontro especial com o <span className="text-cyan-300 font-bold">Pikachu Surfista</span> (com o ataque <strong className="text-cyan-200">Surf</strong>)!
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
        <div className="my-4 p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/45 border border-amber-400/35 flex flex-col sm:flex-row items-center justify-between gap-4 relative">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border-2 border-amber-400 flex flex-col items-center justify-center shrink-0">
              <span className="text-[10px] font-bold uppercase text-amber-300">Nível</span>
              <span className="text-2xl font-black text-white leading-none">{currentTier}</span>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-400">Progresso do Passe</div>
              <div className="text-base font-black text-amber-300">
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
              <span className="text-amber-300">
                {nextTierConfig ? `${currentXp} / ${nextTierConfig.requiredXp} XP` : 'MAX'}
              </span>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700 p-0.5">
              <div
                className="h-full bg-gradient-to-r from-yellow-400 via-amber-400 to-cyan-400 rounded-full transition-all duration-500 shadow-sm shadow-amber-400"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="hidden sm:flex relative flex-col items-center justify-center w-16 h-16 shrink-0">
            <img
              src={getPokemonDisplaySprite(surfingPikachuPreviewCarrier, 'front', spriteStyle)}
              alt="Pikachu Surfista"
              data-pokemon-sprite="true"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const target = e.currentTarget as HTMLImageElement;
                const fallback = getPokemonFallbackSprite(surfingPikachuPreviewCarrier, 'front', spriteStyle);
                if (fallback && target.src !== fallback) target.src = fallback;
              }}
              className="w-14 h-14 object-contain relative z-10 drop-shadow-[0_0_12px_rgba(56,189,248,0.45)]"
            />
            {shouldShowSurfboardOverlay(surfingPikachuPreviewCarrier, spriteStyle) && (
              <SurfboardUnderlay className="w-14 h-4 -mt-3 relative z-0" />
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 mb-3 flex-wrap relative">
          <button
            onClick={() => {
              soundEngine.playClick();
              setActiveTab('rewards');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all border ${
              activeTab === 'rewards'
                ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md shadow-amber-500/25'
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
                ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-md shadow-cyan-500/25'
                : pendingEncounters.length > 0
                ? 'bg-cyan-950/40 text-cyan-200 border-cyan-500/50 hover:bg-cyan-900/40'
                : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Encontros ({pendingEncounters.length})
          </button>
          {encounterBanner && (
            <button
              onClick={() => setActiveTab('encounters')}
              className="ml-auto text-[11px] font-bold text-cyan-200 bg-cyan-500/15 border border-cyan-500/40 px-3 py-1.5 rounded-xl flex items-center gap-1.5 hover:bg-cyan-500/25 transition-all"
            >
              <span>{encounterBanner}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Content Area */}
        {activeTab === 'encounters' ? (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y pr-1 space-y-3 custom-scrollbar relative">
            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-amber-400/25 text-xs text-slate-300 flex items-center gap-2.5">
              <Swords className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                Os encontros resgatados no passe ficam guardados aqui. Inicie <strong className="text-amber-200">um de cada vez</strong> para batalhar e capturar o Pikachu!
              </span>
            </div>

            {pendingEncounters.length === 0 ? (
              <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-slate-800 bg-slate-950/40">
                <Waves className="w-10 h-10 text-slate-700 mx-auto mb-2" />
                <div className="text-sm font-bold text-slate-400">Nenhum encontro pendente no momento</div>
                <div className="text-xs text-slate-500 mt-1">
                  Resgate uma recompensa de encontro com Pikachu na aba Recompensas para liberá-lo aqui.
                </div>
              </div>
            ) : (
              pendingEncounters.map((pkmn, idx) => {
                const isNext = idx === 0;
                const spriteUrl = getPokemonDisplaySprite(pkmn, 'front', spriteStyle);
                const showBoard = shouldShowSurfboardOverlay(pkmn, spriteStyle);

                return (
                  <div
                    key={pkmn.instanceId || `${pkmn.pokedexId}-${idx}`}
                    className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 transition-all ${
                      isNext
                        ? pkmn.isSurfingPikachu
                          ? 'bg-gradient-to-r from-cyan-950/55 via-slate-900 to-amber-950/45 border-cyan-400/75 shadow-lg shadow-cyan-500/20'
                          : 'bg-gradient-to-r from-amber-950/40 via-slate-900 to-yellow-950/30 border-amber-400/70 shadow-lg shadow-amber-500/10'
                        : 'bg-slate-950/70 border-slate-800 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                      <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 flex flex-col items-center justify-center relative shrink-0 overflow-visible">
                        <img
                          src={spriteUrl}
                          alt={pkmn.displayName}
                          data-pokemon-sprite="true"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const target = e.currentTarget as HTMLImageElement;
                            const fallback = getPokemonFallbackSprite(pkmn, 'front', spriteStyle);
                            if (fallback && target.src !== fallback) target.src = fallback;
                          }}
                          className={`w-14 h-14 object-contain relative z-10 ${showBoard ? '-mb-2' : ''}`}
                        />
                        {showBoard && <SurfboardUnderlay className="w-14 h-3.5 relative z-0" />}
                        {pkmn.isShiny && (
                          <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[9px] font-black px-1.5 py-0.5 rounded-full shadow z-20">
                            SHINY
                          </span>
                        )}
                        {pkmn.isSurfingPikachu && (
                          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-cyan-500 text-slate-950 text-[8px] font-black px-1.5 py-0.5 rounded-full shadow whitespace-nowrap z-20">
                            SURF
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-black text-white">{pkmn.displayName}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-400/40">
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
                          {pkmn.isSurfingPikachu
                            ? 'Edição especial! Já sabe o ataque Surf e pode ser capturado!'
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
                            ? 'bg-gradient-to-r from-amber-400 to-cyan-400 hover:from-amber-300 hover:to-cyan-300 text-slate-950 shadow-lg shadow-amber-500/25 active:scale-95'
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
              const isFinalTier = Boolean(tier.isSurfingPikachu);
              const previewCarrier = isFinalTier ? surfingPikachuPreviewCarrier : normalPikachuPreviewCarrier;

              return (
                <div
                  key={tier.tier}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row items-center justify-between gap-3 ${
                    isClaimed
                      ? 'bg-slate-950/60 border-slate-800/80 opacity-70'
                      : isFinalTier && canClaim
                      ? 'bg-gradient-to-r from-cyan-950/55 via-slate-900 to-amber-950/55 border-cyan-400 shadow-lg shadow-cyan-500/20'
                      : canClaim
                      ? 'bg-gradient-to-r from-amber-950/45 via-slate-900 to-yellow-950/35 border-amber-400 shadow-lg shadow-amber-500/15'
                      : isFinalTier
                      ? 'bg-gradient-to-r from-cyan-950/30 via-slate-950 to-amber-950/25 border-cyan-500/45'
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
                          ? 'bg-gradient-to-br from-cyan-400 to-amber-400 text-slate-950 border-cyan-200 shadow-md shadow-cyan-500/25'
                          : isUnlocked
                          ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-md shadow-amber-500/20'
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
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/35">
                            {tier.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Requer <span className="text-amber-300 font-bold">{tier.requiredXp} XP</span> de Batalha
                      </div>
                    </div>
                  </div>

                  {/* Center: Reward preview */}
                  <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-start sm:justify-center">
                    {tier.isEncounterTier && (
                      <div
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-bold ${
                          isFinalTier
                            ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200'
                            : 'bg-amber-400/15 border-amber-400/40 text-amber-200'
                        }`}
                      >
                        <div className="relative flex flex-col items-center justify-center w-8 h-8 shrink-0">
                          <img
                            src={getPokemonDisplaySprite(previewCarrier, 'front', spriteStyle)}
                            alt={isFinalTier ? 'Pikachu Surfista' : 'Pikachu'}
                            data-pokemon-sprite="true"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              const target = e.currentTarget as HTMLImageElement;
                              const fallback = getPokemonFallbackSprite(previewCarrier, 'front', spriteStyle);
                              if (fallback && target.src !== fallback) target.src = fallback;
                            }}
                            className="w-7 h-7 object-contain relative z-10"
                          />
                          {shouldShowSurfboardOverlay(previewCarrier, spriteStyle) && (
                            <SurfboardUnderlay className="w-7 h-2 -mt-1.5 relative z-0" />
                          )}
                        </div>
                        <span>
                          {isFinalTier ? 'Pikachu Surfista' : 'Pikachu'} Nv.{tier.encounterLevel}
                        </span>
                        <span className="text-[10px] text-amber-300 font-semibold">
                          ({formatShinyChance(tier.encounterShinyChance ?? 0.005)})
                        </span>
                      </div>
                    )}
                    {isFinalTier && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-950/60 border border-cyan-400/45 text-[11px] text-cyan-200 font-bold">
                        <Waves className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Aprende Surf!</span>
                      </div>
                    )}

                    {tier.items &&
                      Object.entries(tier.items).map(([itemId, qty]) => {
                        const itemMeta = ITEMS_DATABASE[itemId];
                        if (!qty || qty <= 0) return null;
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
                        className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-amber-400 to-cyan-400 hover:from-amber-300 hover:to-cyan-300 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/25 active:scale-95 transition-all flex items-center justify-center gap-1.5 disabled:opacity-60"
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
            Ganhe XP vencendo batalhas selvagens (<span className="text-amber-300 font-bold">+100 XP</span>), PvP, Reides e missões!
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
