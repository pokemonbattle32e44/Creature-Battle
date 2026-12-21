import {
  RaidDailyConfig,
  RaidLockedRoll,
  RaidRoom,
  RaidScheduleEntry,
  PokemonInstance,
  MegaEvolutionConfig,
} from '../types/pokemon';
import { MEGA_EVOLUTIONS } from '../data/megaEvolutions';
import { ITEMS_DATABASE } from '../data/itemsData';
import { NATIONAL_POKEDEX_INDEX } from '../data/nationalPokedex';
import { fetchPokemonData } from './apiFetcher';
import { createPokemonInstance, applyMegaEvolution } from './pokemonCalc';
import { CLASSIC_SHINY_RATE, applyDynamax, getGigantamaxInfo } from '../data/dynamax';

export const MEGA_SHARDS_REQUIRED = 10;
export const RAID_MAX_PLAYERS = 10;
export const RAID_LOBBY_DURATION_MS = 3 * 60 * 1000; // 3 minutes to invite friends & adjust Team/Box

export function getMegaShardKey(stoneId: string): string {
  return `shard_${stoneId}`;
}

export function getAllMegaStoneConfigs(): Array<{
  stoneId: string;
  stoneName: string;
  sprite: string;
  mega: MegaEvolutionConfig;
}> {
  return Object.values(MEGA_EVOLUTIONS).map((mega) => {
    const item = ITEMS_DATABASE[mega.requiredMegaStone];
    return {
      stoneId: mega.requiredMegaStone,
      stoneName: item?.name || mega.requiredMegaStone,
      sprite: item?.sprite || 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/mega-bracelet.png',
      mega,
    };
  });
}

export function getMegaConfigsForSpecies(speciesId: number): MegaEvolutionConfig[] {
  return Object.values(MEGA_EVOLUTIONS).filter((m) => m.baseSpeciesId === speciesId);
}

const POKEAPI_SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

export function getRaidEntrySpriteUrl(
  speciesId: number,
  isMega?: boolean,
  megaFormId?: string,
  spriteStyle: 'modern' | 'pixel' = 'modern',
  isShiny = false,
  isDynamax = false
): string {
  const shinyPath = isShiny ? 'shiny/' : '';
  if (isMega && megaFormId && MEGA_EVOLUTIONS[megaFormId]) {
    const rawFront = MEGA_EVOLUTIONS[megaFormId].sprites.front;
    const match = rawFront.match(/\/(\d+)\.(?:gif|png)(?:\?.*)?$/i);
    if (match) {
      const formId = match[1];
      if (spriteStyle === 'pixel') {
        return `${POKEAPI_SPRITE_BASE}/${shinyPath}${formId}.png`;
      }
      return `${POKEAPI_SPRITE_BASE}/other/showdown/${shinyPath}${formId}.gif`;
    }
    return rawFront;
  }

  if (isDynamax) {
    const gmax = getGigantamaxInfo(speciesId);
    if (gmax) {
      if (spriteStyle === 'pixel') {
        return `${POKEAPI_SPRITE_BASE}/${shinyPath}${gmax.formId}.png`;
      }
      return `${POKEAPI_SPRITE_BASE}/other/showdown/${shinyPath}${gmax.formId}.gif`;
    }
  }

  if (spriteStyle === 'pixel') {
    if (speciesId > 0 && speciesId <= 649) {
      return `${POKEAPI_SPRITE_BASE}/versions/generation-v/black-white/animated/${shinyPath}${speciesId}.gif`;
    }
    return `${POKEAPI_SPRITE_BASE}/${shinyPath}${speciesId}.png`;
  }
  return `${POKEAPI_SPRITE_BASE}/${shinyPath}${speciesId}.png`;
}

export const MAX_DYNAMAX_PER_POOL = 2;

export function getActiveExcludedSpeciesIds(config: RaidDailyConfig | null, dateKey: string = getTodayKey()): number[] {
  if (!config || !Array.isArray(config.excludedSpeciesIds) || config.excludedSpeciesIds.length === 0) {
    return [];
  }
  // Daily exclusions expire automatically when the date changes
  if (config.excludedDateKey && config.excludedDateKey !== dateKey) {
    return [];
  }
  return Array.from(new Set(config.excludedSpeciesIds.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)));
}

/**
 * Raid Boss battle level:
 * During the fight, the Raid Boss is ALWAYS Lv. 80–90 (never reduced by player level).
 */
export function computeRaidBossLevel(): number {
  return 80 + Math.floor(Math.random() * 11); // 80..90 inclusive
}

/**
 * Captured Pokémon level after defeating the Raid Boss:
 * - Only players leading with a Pokémon ABOVE level 70 capture it at Lv. 80–90.
 * - Otherwise, the captured Pokémon's level is reduced to match the player's current Pokémon.
 */
export function computeRaidCaptureLevel(bossLevel: number, playerLeadLevel: number): number {
  const safeBossLvl = Math.max(80, Math.min(90, Math.round(bossLevel || 80)));
  const safeLeadLvl = Math.max(1, Math.min(100, Math.round(playerLeadLevel || 1)));
  if (safeLeadLvl > 70) {
    return safeBossLvl;
  }
  return Math.max(1, Math.min(70, safeLeadLvl));
}

export function getRecommendedRaidStats(
  speciesId: number,
  isMega = false,
  megaFormId?: string,
  isDynamax = false
): {
  level: number;
  hpMultiplier: number;
  atkMultiplier: number;
  cooldownMinutes: number;
  rewardMegaStoneId?: string;
} {
  const dex = NATIONAL_POKEDEX_INDEX[speciesId - 1];
  const megas = getMegaConfigsForSpecies(speciesId);
  const chosenMega = megaFormId ? MEGA_EVOLUTIONS[megaFormId] : megas[0];

  if (isMega && chosenMega) {
    const isLegendaryMega = Boolean(dex?.isRestricted || dex?.isMythical);
    return {
      level: isLegendaryMega ? 90 : 85,
      hpMultiplier: isLegendaryMega ? 24 : 20,
      atkMultiplier: isLegendaryMega ? 2.3 : 2.05,
      cooldownMinutes: isLegendaryMega ? 60 : 30,
      rewardMegaStoneId: chosenMega.requiredMegaStone,
    };
  }

  if (dex?.isRestricted || dex?.isMythical) {
    return {
      level: 90,
      hpMultiplier: isDynamax ? 25 : 22,
      atkMultiplier: isDynamax ? 2.35 : 2.25,
      cooldownMinutes: 60,
      rewardMegaStoneId: chosenMega?.requiredMegaStone,
    };
  }

  if (dex?.isUltraBeast || dex?.isParadox) {
    return {
      level: 86,
      hpMultiplier: isDynamax ? 22 : 19,
      atkMultiplier: isDynamax ? 2.2 : 2.1,
      cooldownMinutes: 45,
      rewardMegaStoneId: chosenMega?.requiredMegaStone,
    };
  }

  if (dex?.isPseudoLegendary) {
    return {
      level: 84,
      hpMultiplier: isDynamax ? 21 : 18,
      atkMultiplier: isDynamax ? 2.15 : 2.05,
      cooldownMinutes: 25,
      rewardMegaStoneId: chosenMega?.requiredMegaStone,
    };
  }

  if (isDynamax) {
    return {
      level: 85,
      hpMultiplier: 20,
      atkMultiplier: 2.05,
      cooldownMinutes: 20,
      rewardMegaStoneId: chosenMega?.requiredMegaStone,
    };
  }

  // Standard Titã Raid Boss (huge HP & boosted damage, hard to solo!)
  return {
    level: 82,
    hpMultiplier: 16,
    atkMultiplier: 1.9,
    cooldownMinutes: 15,
    rewardMegaStoneId: chosenMega?.requiredMegaStone,
  };
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const EVERYDAY_TITAN_COMMON_IDS: number[] = [
  16, 17, 19, 20, 25, 37, 43, 52, 54, 58, 60, 63, 66, 69, 72, 74, 77, 79, 81, 88, 90, 92, 96, 98,
  100, 102, 104, 109, 111, 116, 118, 120, 129, 133, 161, 165, 179, 183, 194, 216, 220, 261, 263,
  270, 280, 285, 304, 309, 328, 396, 399, 403, 506, 519, 529, 551, 661, 677, 725, 744, 821, 831,
  833, 835, 848, 868, 915, 921, 926, 957,
];

const EVERYDAY_GMAX_COMMON_IDS: number[] = [
  12, 25, 52, 68, 94, 99, 131, 133, 143, 569, 823, 826, 834, 839, 841, 842, 844, 849, 851, 858, 861, 869, 879,
];

export function getDefaultDailyRaidPool(
  dateKey: string = getTodayKey(),
  excludedSpeciesIds: number[] = []
): RaidScheduleEntry[] {
  const excludedSet = new Set(excludedSpeciesIds);
  const numericSeed = dateKey.split('-').reduce((acc, part) => acc * 100 + Number(part), 7);
  const rand = seededRand(numericSeed);

  const pickDistinct = <T,>(arr: T[], count: number): T[] => {
    const copy = [...arr];
    const picked: T[] = [];
    while (picked.length < count && copy.length > 0) {
      const idx = Math.floor(rand() * copy.length);
      picked.push(copy.splice(idx, 1)[0]);
    }
    return picked;
  };

  // Exactly 2 Dynamax Pokémon (preferring common Gmax species)
  const gmaxCommonPool = NATIONAL_POKEDEX_INDEX.filter(
    (e) =>
      EVERYDAY_GMAX_COMMON_IDS.includes(e.id) &&
      !e.isRestricted &&
      !e.isMythical &&
      !excludedSet.has(e.id)
  );
  const pickedDynamax = pickDistinct(gmaxCommonPool, MAX_DYNAMAX_PER_POOL);
  const pickedDynamaxIds = new Set(pickedDynamax.map((p) => p.id));

  // Remaining 4 slots are Titan bosses (cannot Dynamax, huge HP + boosted ATK)
  const titanPool = NATIONAL_POKEDEX_INDEX.filter(
    (e) =>
      EVERYDAY_TITAN_COMMON_IDS.includes(e.id) &&
      !e.isRestricted &&
      !e.isMythical &&
      !e.isUltraBeast &&
      !e.isParadox &&
      !e.isPseudoLegendary &&
      !excludedSet.has(e.id) &&
      !pickedDynamaxIds.has(e.id)
  );
  const pickedTitans = pickDistinct(titanPool, 4);

  const entries: RaidScheduleEntry[] = [
    ...pickedDynamax.map((pkmn) => {
      const base = getRecommendedRaidStats(pkmn.id, false, undefined, true);
      return {
        speciesId: pkmn.id,
        speciesName: pkmn.displayName,
        isMega: false,
        isDynamax: true,
        isTitan: false,
        shinyChance: CLASSIC_SHINY_RATE,
        ...base,
        level: 85,
        hpMultiplier: 20,
        atkMultiplier: 2.05,
        cooldownMinutes: 20,
      };
    }),
    ...pickedTitans.map((pkmn) => {
      const base = getRecommendedRaidStats(pkmn.id, false, undefined, false);
      return {
        speciesId: pkmn.id,
        speciesName: pkmn.displayName,
        isMega: false,
        isDynamax: false,
        isTitan: true,
        shinyChance: CLASSIC_SHINY_RATE,
        ...base,
        level: 82,
        hpMultiplier: 16,
        atkMultiplier: 1.9,
        cooldownMinutes: 15,
      };
    }),
  ];

  // Fallback safeguard if Admin banned almost all common Pokémon
  if (entries.length === 0) {
    const fallbackPool = NATIONAL_POKEDEX_INDEX.filter(
      (e) => !e.isRestricted && !e.isMythical && !e.isUltraBeast && !excludedSet.has(e.id)
    ).slice(0, 6);
    fallbackPool.forEach((pkmn, idx) => {
      const isDmax = idx < MAX_DYNAMAX_PER_POOL;
      const base = getRecommendedRaidStats(pkmn.id, false, undefined, isDmax);
      entries.push({
        speciesId: pkmn.id,
        speciesName: pkmn.displayName,
        isMega: false,
        isDynamax: isDmax,
        isTitan: !isDmax,
        shinyChance: CLASSIC_SHINY_RATE,
        ...base,
      });
    });
  }

  // Deduplicate by speciesId
  const seen = new Set<string>();
  return entries.filter((e) => {
    const k = `${e.speciesId}_${e.megaFormId || (e.isDynamax ? 'dmax' : 'titan')}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Ensures at most 2 entries in any pool are Dynamax; the rest become Titan bosses. */
export function enforceDynamaxCapOnPool(pool: RaidScheduleEntry[]): RaidScheduleEntry[] {
  let dmaxCount = 0;
  return pool.map((entry) => {
    if (entry.isMega) {
      return { ...entry, isDynamax: false, isTitan: false };
    }
    if (entry.isDynamax && dmaxCount < MAX_DYNAMAX_PER_POOL) {
      dmaxCount++;
      return { ...entry, isDynamax: true, isTitan: false };
    }
    return { ...entry, isDynamax: false, isTitan: true };
  });
}

export function getActiveRaidPool(config: RaidDailyConfig | null): {
  pool: RaidScheduleEntry[];
  isCustom: boolean;
  label: string;
  endsAt?: string;
  excludedSpeciesIds: number[];
} {
  const todayKey = getTodayKey();
  const excludedIds = getActiveExcludedSpeciesIds(config, todayKey);
  const excludedSet = new Set(excludedIds);

  if (config && Array.isArray(config.activePool) && config.activePool.length > 0) {
    const now = Date.now();
    const startOk = !config.startsAt || new Date(config.startsAt).getTime() <= now;
    const endOk = !config.endsAt || new Date(config.endsAt).getTime() >= now;
    if (startOk && endOk) {
      const filtered = config.activePool.filter((e) => !excludedSet.has(e.speciesId));
      const capped = enforceDynamaxCapOnPool(filtered);
      if (capped.length > 0) {
        return {
          pool: capped,
          isCustom: true,
          label: config.mode === 'timed' ? 'Rotação Especial por Tempo' : 'Rotação Definida pelo Admin',
          endsAt: config.endsAt,
          excludedSpeciesIds: excludedIds,
        };
      }
    }
  }

  return {
    pool: getDefaultDailyRaidPool(todayKey, excludedIds),
    isCustom: false,
    label: `Rotação Diária (${todayKey})`,
    excludedSpeciesIds: excludedIds,
  };
}

export function rollRaidBoss(pool: RaidScheduleEntry[]): RaidLockedRoll {
  const source = pool.length > 0 ? pool : getDefaultDailyRaidPool();
  const entry = source[Math.floor(Math.random() * source.length)];
  // Classic shiny odds (1 / 4096) unless admin explicitly configured a custom override
  const shinyChance = typeof entry.shinyChance === 'number' ? entry.shinyChance : CLASSIC_SHINY_RATE;
  const isShiny = Math.random() < shinyChance;
  const isMega = Boolean(entry.isMega && entry.megaFormId);
  const isDynamax = !isMega && Boolean(entry.isDynamax);
  const isTitan = !isMega && !isDynamax;
  const bossBattleLevel = computeRaidBossLevel(); // Always Lv. 80–90 in battle!
  return {
    speciesId: entry.speciesId,
    speciesName: entry.speciesName,
    isMega,
    megaFormId: entry.megaFormId,
    isDynamax,
    isTitan,
    level: bossBattleLevel,
    isShiny,
    hpMultiplier: Math.max(entry.hpMultiplier || 16, isDynamax ? 16 : 12),
    atkMultiplier: Math.max(entry.atkMultiplier || 1.9, 1.75),
    cooldownMinutes: entry.cooldownMinutes || 15,
    rewardMegaStoneId: entry.rewardMegaStoneId,
    rolledAt: new Date().toISOString(),
  };
}

export async function buildRaidBossInstance(roll: RaidLockedRoll): Promise<PokemonInstance> {
  const baseData = (await fetchPokemonData(roll.speciesId)) || (await fetchPokemonData(25))!;
  let boss = createPokemonInstance(baseData, roll.level, roll.isShiny);

  if (roll.isMega && roll.megaFormId && MEGA_EVOLUTIONS[roll.megaFormId]) {
    boss = applyMegaEvolution(boss, MEGA_EVOLUTIONS[roll.megaFormId]);
  } else if (roll.isDynamax) {
    boss = {
      ...applyDynamax(boss),
      canDynamax: true,
      isTitan: false,
      dynamaxTurnsLeft: 99, // Boss stays Dynamaxed until defeated!
    };
  } else {
    // Titã Raid Boss: boosted HP & attack, CANNOT Dynamax!
    boss = {
      ...boss,
      canDynamax: false,
      isDynamax: false,
      isGigantamax: false,
      isTitan: true,
    };
  }

  // Scale HP hugely from base (avoid quadruple stacking if already doubled by applyDynamax)
  const baseHpForScaling = boss.originalHpBeforeDynamax?.maxHp || boss.maxHp;
  const boostedMaxHp = Math.max(600, Math.round(baseHpForScaling * roll.hpMultiplier));
  const boostedAtk = Math.round(boss.calculatedStats.atk * roll.atkMultiplier);
  const boostedSpAtk = Math.round(boss.calculatedStats.spAtk * roll.atkMultiplier);

  return {
    ...boss,
    maxHp: boostedMaxHp,
    currentHp: boostedMaxHp,
    calculatedStats: {
      ...boss.calculatedStats,
      hp: boostedMaxHp,
      atk: boostedAtk,
      spAtk: boostedSpAtk,
    },
  };
}

export async function buildCapturedPokemonFromRaid(
  raid: RaidRoom,
  playerLeadLevel: number
): Promise<PokemonInstance> {
  const baseData = (await fetchPokemonData(raid.boss.pokedexId)) || (await fetchPokemonData(25))!;
  const isShiny = Boolean(raid.boss.isShiny);
  // Boss HP reverts to normal (createPokemonInstance) and level reduces if lead Pokémon <= Lv.70
  const captureLevel = computeRaidCaptureLevel(raid.boss.level, playerLeadLevel);
  const captured = createPokemonInstance(baseData, captureLevel, isShiny);
  const isDmaxRaid = Boolean(raid.isDynamaxRaid) && !raid.isMegaRaid && !raid.isTitanRaid;
  const isTitanRaid = Boolean(raid.isTitanRaid) || (!isDmaxRaid && !raid.isMegaRaid);
  return {
    ...captured,
    canDynamax: isDmaxRaid,
    isGigantamax: isDmaxRaid && Boolean(getGigantamaxInfo(baseData.id)),
    isTitan: isTitanRaid,
  };
}

export function generateRaidRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'R';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function formatRemainingTime(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSec = Math.ceil(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeRaidRewards(
  raid: RaidRoom,
  hasKeyStone: boolean,
  playerTeam: PokemonInstance[] = [],
  inventory: Record<string, number> = {}
): {
  money: number;
  battlePassXp: number;
  primaryShardStoneId: string;
  primaryShardQty: number;
  bonusShardStoneId?: string;
  bonusShardQty?: number;
  grantKeyStone: boolean;
} {
  const allStones = Object.values(MEGA_EVOLUTIONS).map((m) => m.requiredMegaStone);
  const bossMegas = getMegaConfigsForSpecies(raid.boss.pokedexId);
  const bossStoneId = bossMegas.length > 0
    ? bossMegas[Math.floor(Math.random() * bossMegas.length)].requiredMegaStone
    : undefined;
  const fallbackStone = allStones[Math.floor(Math.random() * allStones.length)];
  const primaryShardStoneId = raid.rewardMegaStoneId || bossStoneId || fallbackStone;

  // Find Mega-capable Pokémon in the player's team (prioritize ones whose stone the player doesn't own yet)
  const playerMegaStones: string[] = [];
  for (const pkmn of playerTeam) {
    if (!pkmn) continue;
    const megas = getMegaConfigsForSpecies(pkmn.pokedexId);
    for (const m of megas) {
      if (!playerMegaStones.includes(m.requiredMegaStone)) {
        playerMegaStones.push(m.requiredMegaStone);
      }
    }
  }
  const unownedPlayerStones = playerMegaStones.filter((s) => !(inventory[s] > 0));
  const candidatePlayerStone =
    unownedPlayerStones.length > 0
      ? unownedPlayerStones[Math.floor(Math.random() * unownedPlayerStones.length)]
      : playerMegaStones.length > 0
      ? playerMegaStones[Math.floor(Math.random() * playerMegaStones.length)]
      : undefined;

  let bonusShardStoneId: string | undefined;
  let bonusShardQty: number | undefined;

  // Boosted bonus shard chance (40%) for the player's own Mega-capable Pokémon (fragments only)
  if (candidatePlayerStone && Math.random() < 0.4) {
    bonusShardStoneId = candidatePlayerStone;
    bonusShardQty = 1;
  }

  const isLegendaryOrMythical = Boolean(raid.boss.isRestricted || raid.boss.isMythical);
  const primaryShardQty = raid.isMegaRaid ? 2 : isLegendaryOrMythical ? 1 : 1;
  const money = raid.isMegaRaid ? 4000 : isLegendaryOrMythical ? 5000 : 2500;
  const battlePassXp = raid.isMegaRaid ? 250 : isLegendaryOrMythical ? 300 : 180;

  return {
    money,
    battlePassXp,
    primaryShardStoneId,
    primaryShardQty,
    bonusShardStoneId,
    bonusShardQty,
    grantKeyStone: !hasKeyStone,
  };
}
