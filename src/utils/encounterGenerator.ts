import { PokemonInstance, BiomeType, GameEvent } from '../types/pokemon';
import { NATIONAL_POKEDEX_INDEX, getMinSpawnLevel } from '../data/nationalPokedex';
import { ITEMS_DATABASE } from '../data/itemsData';
import { fetchPokemonData } from './apiFetcher';
import { createPokemonInstance } from './pokemonCalc';
import { getBiomeConfig } from '../data/environments';

export async function generateWildEncounter(
  leadLevel: number,
  activeIncenseId?: string | null,
  currentBiome: BiomeType = 'forest',
  activeEvents: GameEvent[] = []
): Promise<{ wildInstance: PokemonInstance; consumedIncense: boolean }> {
  let consumedIncense = false;
  let isShinyIncense = false;
  let isPseudoIncense = false;
  let typeFilter: string | null = null;

  if (activeIncenseId && ITEMS_DATABASE[activeIncenseId]) {
    const item = ITEMS_DATABASE[activeIncenseId];
    if (item.category === 'incense') {
      consumedIncense = true;
      if (item.incenseSpecial === 'shiny') isShinyIncense = true;
      if (item.incenseSpecial === 'pseudo') isPseudoIncense = true;
      if (item.incenseType) typeFilter = item.incenseType;
    }
  }

  // Active Events calculation
  let eventShinyMult = 1.0;
  const eventBoostedSpecies: Record<string, number> = {};

  for (const ev of activeEvents) {
    if (!ev.active) continue;
    // Check if event targets this biome specifically (unless allowInAllBiomes is true)
    if (!ev.allowInAllBiomes && ev.targetBiomes && ev.targetBiomes.length > 0 && !ev.targetBiomes.includes(currentBiome)) {
      continue;
    }
    if (ev.shinyMultiplier && ev.shinyMultiplier > eventShinyMult) {
      eventShinyMult = ev.shinyMultiplier;
    }
    if (ev.spawnBoosts) {
      // Check if this boosted species is restricted to specific biomes
      const biomesForSpecies = ev.boostedSpeciesBiomes;
      const appliesToCurrentBiome = ev.allowInAllBiomes || !biomesForSpecies || biomesForSpecies.length === 0 || biomesForSpecies.includes(currentBiome);
      if (appliesToCurrentBiome) {
        for (const [key, pct] of Object.entries(ev.spawnBoosts)) {
          eventBoostedSpecies[key] = (eventBoostedSpecies[key] || 0) + pct;
        }
      }
    }
  }

  // 1. Shiny Roll (Natural Shiny encounters ARE allowed!)
  let baseShinyChance = isShinyIncense ? 0.50 : 0.005;
  baseShinyChance = Math.min(0.95, baseShinyChance * eventShinyMult);
  const isShiny = Math.random() < baseShinyChance;

  // 2. Rarity Tier Roll (Legendaries, Mythicals, Ultra Beasts, Paradox and special bosses NEVER appear naturally)
  let chosenTier: 'pseudo' | 'regular' = 'regular';
  const rTier = Math.random();

  if (isPseudoIncense) {
    chosenTier = rTier < 0.20 ? 'pseudo' : 'regular';
  } else if (isShiny) {
    chosenTier = rTier < 0.0002 ? 'pseudo' : 'regular';
  } else {
    chosenTier = rTier < 0.001 ? 'pseudo' : 'regular';
  }

  // Helper: strictly exclude Legendaries, Mythicals, Ultra Beasts, Paradox, Ghost & MissingNo
  // Ditto (#132) and Shiny Pokémon are explicitly allowed!
  const isSpecialNaturalBlocked = (
    id: number,
    name?: string,
    extraFlags?: { isRestricted?: boolean; isMythical?: boolean; isUltraBeast?: boolean; isParadox?: boolean }
  ): boolean => {
    if (id === 132) return false; // Ditto is allowed naturally
    if (id === 0 || id === 9999) return true;
    const lowerName = name?.toLowerCase();
    if (lowerName === 'ghost' || lowerName === 'missingno') return true;
    const dexEntry = NATIONAL_POKEDEX_INDEX[id - 1];
    if (
      dexEntry?.isRestricted ||
      dexEntry?.isMythical ||
      dexEntry?.isUltraBeast ||
      dexEntry?.isParadox ||
      extraFlags?.isRestricted ||
      extraFlags?.isMythical ||
      extraFlags?.isUltraBeast ||
      extraFlags?.isParadox
    ) {
      return true;
    }
    return false;
  };

  // Helper: check if species is strictly allowed for the player's current leadLevel AND not special
  const isAllowedForLevel = (
    id: number,
    name?: string,
    extraFlags?: { isRestricted?: boolean; isMythical?: boolean; isUltraBeast?: boolean; isParadox?: boolean }
  ) => {
    if (isSpecialNaturalBlocked(id, name, extraFlags)) return false;
    const dexEntry = NATIONAL_POKEDEX_INDEX[id - 1];
    const reqMin = Math.max(getMinSpawnLevel(id), dexEntry?.minSpawnLevel || 1);
    return reqMin <= leadLevel;
  };

  // Biome-accurate type rules so Pokémon always match the region they appear in
  // (e.g. no Magikarp/Water-only Pokémon in plains/forests/deserts/volcanoes!)
  const BIOME_TYPE_RULES: Record<BiomeType, { allowed: string[]; blocked: string[] }> = {
    forest: {
      allowed: ['grass', 'bug', 'normal', 'flying', 'poison', 'fairy'],
      blocked: ['water', 'fire', 'ice', 'rock', 'steel', 'dragon'],
    },
    ocean: {
      allowed: ['water', 'flying', 'ice'],
      blocked: ['fire', 'ground', 'rock', 'grass', 'bug', 'fighting', 'ghost', 'steel'],
    },
    plain: {
      allowed: ['normal', 'electric', 'fighting', 'flying', 'fairy', 'grass', 'ground'],
      blocked: ['water', 'ice', 'ghost', 'dragon', 'steel', 'rock'],
    },
    desert: {
      allowed: ['ground', 'rock', 'steel', 'fire', 'bug', 'dark'],
      blocked: ['water', 'ice', 'grass', 'fairy', 'ghost'],
    },
    cave: {
      allowed: ['rock', 'ground', 'poison', 'ghost', 'dark', 'steel', 'electric', 'bug', 'dragon'],
      blocked: ['water', 'grass', 'fire', 'ice', 'fairy', 'flying'],
    },
    mountain: {
      allowed: ['ice', 'rock', 'steel', 'dragon', 'flying', 'fighting'],
      blocked: ['water', 'fire', 'grass', 'bug', 'poison', 'ground'],
    },
    volcano: {
      allowed: ['fire', 'rock', 'ground', 'dragon', 'steel', 'dark'],
      blocked: ['water', 'ice', 'grass', 'fairy', 'bug', 'flying'],
    },
    swamp: {
      allowed: ['poison', 'water', 'bug', 'ghost', 'dark', 'ground', 'grass', 'dragon'],
      blocked: ['fire', 'ice', 'rock', 'steel', 'electric', 'fairy'],
    },
    ruins: {
      allowed: ['psychic', 'ghost', 'rock', 'steel', 'ground', 'dragon', 'dark', 'fairy'],
      blocked: ['water', 'ice', 'bug', 'grass'],
    },
  };

  // Curated pool IDs are always trusted for their own biome
  const biomeConfig = getBiomeConfig(currentBiome);
  const curatedIdsForBiome = new Set(biomeConfig.encounterPool.map((e) => e.id));
  const biomeRule = BIOME_TYPE_RULES[currentBiome] || BIOME_TYPE_RULES.forest;

  const matchesBiomeHabitat = (id: number, types: string[]): boolean => {
    if (curatedIdsForBiome.has(id)) return true;
    // Allow Ditto in ruins (canonical!)
    if (currentBiome === 'ruins' && id === 132) return true;
    // Block if ANY type is strictly forbidden for this biome (prevents e.g. Water/Ground or Water/Flying in plains)
    if (types.some((t) => biomeRule.blocked.includes(t))) return false;
    // Must have at least one allowed type for this biome
    return types.some((t) => biomeRule.allowed.includes(t));
  };

  let chosenSpeciesId: number | null = null;

  // Build reusable level-safe AND biome-accurate National Pokedex candidate pool
  const buildCandidatePool = (excludedIds: Set<number> = new Set()) => {
    let pool = NATIONAL_POKEDEX_INDEX.filter((entry) => {
      if (excludedIds.has(entry.id)) return false;
      if (!isAllowedForLevel(entry.id, entry.name)) return false;
      if (chosenTier === 'pseudo') return entry.isPseudoLegendary && matchesBiomeHabitat(entry.id, entry.types);
      return !entry.isRestricted && !entry.isMythical && !entry.isPseudoLegendary && !entry.isUltraBeast && !entry.isParadox;
    });

    // Enforce biome habitat matching when no explicit type incense overrides it
    if (!typeFilter) {
      const biomeMatched = pool.filter((e) => matchesBiomeHabitat(e.id, e.types));
      if (biomeMatched.length > 0) {
        pool = biomeMatched;
      } else {
        // Fallback strictly to curated biome pool (never jump to an unrelated biome!)
        const curatedFallback = NATIONAL_POKEDEX_INDEX.filter(
          (e) => !excludedIds.has(e.id) && curatedIdsForBiome.has(e.id) && isAllowedForLevel(e.id, e.name)
        );
        if (curatedFallback.length > 0) {
          pool = curatedFallback;
        }
      }
    }

    // If player lead is below level 10 and tier is regular, strictly keep basic (unevolved) species
    if (leadLevel < 10 && chosenTier === 'regular') {
      const basicPool = pool.filter((e) => e.isStage1Basic && (e.minSpawnLevel || 1) <= 1);
      if (basicPool.length > 0) {
        pool = basicPool;
      }
    }

    if (typeFilter) {
      const typeMatched = pool.filter((e) => e.types.includes(typeFilter as any));
      if (typeMatched.length > 0) {
        pool = typeMatched;
      } else {
        pool = NATIONAL_POKEDEX_INDEX.filter(
          (e) =>
            !excludedIds.has(e.id) &&
            isAllowedForLevel(e.id, e.name) &&
            !e.isRestricted &&
            e.types.includes(typeFilter as any)
        );
      }
    }

    if (pool.length === 0) {
      // Safe ultimate fallback: basic stage-1 Pokémon from the current biome
      pool = NATIONAL_POKEDEX_INDEX.filter(
        (e) =>
          !excludedIds.has(e.id) &&
          !isSpecialNaturalBlocked(e.id, e.name) &&
          e.isStage1Basic &&
          matchesBiomeHabitat(e.id, e.types) &&
          getMinSpawnLevel(e.id) <= leadLevel
      );
    }

    if (pool.length === 0) {
      const firstCurated = biomeConfig.encounterPool[0]?.id || 16;
      pool = NATIONAL_POKEDEX_INDEX.filter((e) => e.id === firstCurated || e.id === 16 || e.id === 19);
    }

    return pool;
  };

  // Pick from curated biome encounter table (78% chance when no special incense / type filter)
  // The remaining 22% picks strictly from biome-matched National Pokédex species!
  if (!isPseudoIncense && !typeFilter && chosenTier === 'regular' && Math.random() < 0.78) {
    // Strictly filter out Legendaries, Mythicals, Ultra Beasts, Paradox, Ghost (9999), MissingNO (0), and any species whose minSpawnLevel > leadLevel
    const table = biomeConfig.encounterPool.filter((e) => isAllowedForLevel(e.id, e.name));

    // If an active event targets this biome with boosted species, inject it ONLY if allowed for player's leadLevel and non-special
    for (const [speciesKey, boostPct] of Object.entries(eventBoostedSpecies)) {
      const speciesIdNum = parseInt(speciesKey, 10);
      if (speciesIdNum && isAllowedForLevel(speciesIdNum) && !table.some((e) => e.id === speciesIdNum)) {
        table.push({ id: speciesIdNum, name: `Event #${speciesIdNum}`, weight: Math.floor(20 * (1 + boostPct / 100)) });
      }
    }

    if (table.length > 0) {
      const weightedTable = table.map((entry) => {
        let weight = entry.weight;
        const boostPct = eventBoostedSpecies[String(entry.id)] || eventBoostedSpecies[entry.name.toLowerCase()];
        if (boostPct) {
          weight = Math.floor(weight * (1 + boostPct / 100));
        }
        return { id: entry.id, weight };
      });

      const totalWeight = weightedTable.reduce((acc, curr) => acc + curr.weight, 0);
      let randWeight = Math.random() * totalWeight;

      for (const item of weightedTable) {
        if (randWeight < item.weight) {
          chosenSpeciesId = item.id;
          break;
        }
        randWeight -= item.weight;
      }
    }
  }

  // Fallback to National Pokedex filtering if not chosen via biome table
  const pickWeightedFromPool = (pool: typeof NATIONAL_POKEDEX_INDEX): number => {
    const poolWithWeights = pool.map((c) => {
      let weight = 10;
      const boostPct = eventBoostedSpecies[String(c.id)] || eventBoostedSpecies[c.name.toLowerCase()];
      if (boostPct) {
        weight = Math.floor(weight * (1 + boostPct / 100));
      }
      return { id: c.id, weight };
    });

    const totalPoolWeight = poolWithWeights.reduce((a, b) => a + b.weight, 0);
    let r = Math.random() * totalPoolWeight;
    for (const entry of poolWithWeights) {
      if (r < entry.weight) {
        return entry.id;
      }
      r -= entry.weight;
    }
    return pool[0]?.id || 25;
  };

  const rejectedIds = new Set<number>();
  if (!chosenSpeciesId) {
    chosenSpeciesId = pickWeightedFromPool(buildCandidatePool(rejectedIds));
  }

  // 4. Wild level scaling bounded by lead level
  let wildLevel: number;
  if (leadLevel < 10) {
    // Below level 10: wild encounters are level 1 to 3
    wildLevel = Math.floor(Math.random() * 3) + 1;
  } else {
    const rawLevel = leadLevel + (Math.floor(Math.random() * 5) - 2);
    wildLevel = Math.max(1, Math.min(100, rawLevel));
  }

  // 5. Fetch Full Base Data AND strictly verify minSpawnLevel against leadLevel
  // If PokeAPI reveals an evolution requirement higher than leadLevel, reject and re-roll!
  let baseData = await fetchPokemonData(chosenSpeciesId);
  let attempts = 0;

  while (attempts < 6) {
    if (!baseData) {
      rejectedIds.add(chosenSpeciesId);
      chosenSpeciesId = pickWeightedFromPool(buildCandidatePool(rejectedIds));
      baseData = await fetchPokemonData(chosenSpeciesId);
      attempts++;
      continue;
    }

    const reqMinLevel = Math.max(baseData.minSpawnLevel || 1, getMinSpawnLevel(baseData.id));
    const blockedSpecial = isSpecialNaturalBlocked(baseData.id, baseData.name, {
      isRestricted: baseData.isRestricted,
      isMythical: baseData.isMythical,
      isUltraBeast: baseData.isUltraBeast,
      isParadox: baseData.isParadox,
    });
    if (blockedSpecial || reqMinLevel > leadLevel) {
      rejectedIds.add(baseData.id);
      const retryPool = buildCandidatePool(rejectedIds);
      chosenSpeciesId = pickWeightedFromPool(retryPool);
      baseData = await fetchPokemonData(chosenSpeciesId);
      attempts++;
      continue;
    }

    // Also block evolved species when leadLevel < 10 if PokeAPI reveals !isStage1Basic and it's a regular encounter
    if (leadLevel < 10 && chosenTier === 'regular' && !baseData.isStage1Basic && reqMinLevel > 1) {
      rejectedIds.add(baseData.id);
      const retryPool = buildCandidatePool(rejectedIds);
      chosenSpeciesId = pickWeightedFromPool(retryPool);
      baseData = await fetchPokemonData(chosenSpeciesId);
      attempts++;
      continue;
    }

    break;
  }

  // Final safety guarantee: never spawn a special/legendary species or one whose min level exceeds leadLevel
  if (
    !baseData ||
    isSpecialNaturalBlocked(baseData.id, baseData.name, {
      isRestricted: baseData.isRestricted,
      isMythical: baseData.isMythical,
      isUltraBeast: baseData.isUltraBeast,
      isParadox: baseData.isParadox,
    }) ||
    Math.max(baseData.minSpawnLevel || 1, getMinSpawnLevel(baseData.id)) > leadLevel
  ) {
    const safePool = biomeConfig.encounterPool.filter((e) => {
      const dex = NATIONAL_POKEDEX_INDEX[e.id - 1];
      return !isSpecialNaturalBlocked(e.id, e.name) && dex?.isStage1Basic && getMinSpawnLevel(e.id) <= leadLevel;
    });
    const safeId = safePool.length > 0 ? safePool[Math.floor(Math.random() * safePool.length)].id : 16; // Pidgey
    baseData = (await fetchPokemonData(safeId)) || (await fetchPokemonData(25))!;
  }

  // Clamp wildLevel to be at least the species' minimum spawn level (e.g. Doublade is always >= 35)
  const speciesMinLevel = Math.max(baseData.minSpawnLevel || 1, getMinSpawnLevel(baseData.id));
  wildLevel = Math.max(speciesMinLevel, Math.min(100, wildLevel));

  // 6. Natural Evolution Progression by Level:
  // Advance along evolution chain ONLY if BOTH wildLevel AND leadLevel meet the evolution's minLevel!
  let currentBase = baseData;
  let safetySteps = 0;
  while (
    currentBase.evolution &&
    currentBase.evolution.minLevel &&
    wildLevel >= currentBase.evolution.minLevel &&
    leadLevel >= currentBase.evolution.minLevel &&
    safetySteps < 5
  ) {
    const nextEvo = await fetchPokemonData(currentBase.evolution.targetId);
    if (!nextEvo || nextEvo.id === currentBase.id) break;
    const nextReq = Math.max(nextEvo.minSpawnLevel || 1, getMinSpawnLevel(nextEvo.id));
    if (nextReq > leadLevel) break;
    currentBase = nextEvo;
    safetySteps++;
  }
  baseData = currentBase;

  // Prevent pre-evolution appearing at or above its natural evolution level
  if (baseData.evolution && baseData.evolution.minLevel && wildLevel >= baseData.evolution.minLevel) {
    wildLevel = Math.max(speciesMinLevel, baseData.evolution.minLevel - 1);
  }

  const wildInstance = createPokemonInstance(baseData, wildLevel, isShiny);

  return { wildInstance, consumedIncense };
}
