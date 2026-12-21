import { PokemonBaseData, PokemonType } from '../types/pokemon';
import { STARTERS_AND_POKEMON_DATABASE, RESTRICTED_SPECIES_IDS, getSpriteUrls } from '../data/startersAndPokemon';
import { NATIONAL_POKEDEX_INDEX, getPokemonClassification, getMinSpawnLevel } from '../data/nationalPokedex';
import { MOVES_DATABASE } from '../data/movesData';

const pokemonCache: Record<string | number, PokemonBaseData> = { ...STARTERS_AND_POKEMON_DATABASE };

// List of Portuguese or English move mappings to our internal move IDs
const MOVE_MAPPING: Record<string, string> = {
  tackle: 'tackle',
  scratch: 'scratch',
  pound: 'pound',
  'quick-attack': 'quick_attack',
  'body-slam': 'body_slam',
  'hyper-beam': 'hyper_beam',
  'swords-dance': 'swords_dance',
  growl: 'growl',
  'tail-whip': 'tail_whip',
  recover: 'recover',
  protect: 'protect',
  substitute: 'substitute',
  ember: 'ember',
  flamethrower: 'flamethrower',
  'fire-blast': 'fire_blast',
  'fire-punch': 'fire_punch',
  'flare-blitz': 'flare_blitz',
  'sunny-day': 'sunny_day',
  'water-gun': 'water_gun',
  surf: 'surf',
  'hydro-pump': 'hydro_pump',
  'water-pulse': 'water_pulse',
  waterfall: 'waterfall',
  'rain-dance': 'rain_dance',
  'vine-whip': 'vine_whip',
  'razor-leaf': 'razor_leaf',
  'giga-drain': 'giga_drain',
  'energy-ball': 'energy_ball',
  'leech-seed': 'leech_seed',
  spore: 'spore',
  'thunder-shock': 'thunder_shock',
  thunderbolt: 'thunderbolt',
  thunder: 'thunder',
  'thunder-wave': 'thunder_wave',
  'volt-tackle': 'volt_tackle',
  'ice-beam': 'ice_beam',
  blizzard: 'blizzard',
  'ice-shard': 'ice_shard',
  'icicle-spear': 'icicle_spear',
  'karate-chop': 'karate_chop',
  'close-combat': 'close_combat',
  'aura-sphere': 'aura_sphere',
  'bulk-up': 'bulk_up',
  'poison-sting': 'poison_sting',
  'sludge-bomb': 'sludge_bomb',
  toxic: 'toxic',
  'mud-slap': 'mud_slap',
  earthquake: 'earthquake',
  'earth-power': 'earth_power',
  gust: 'gust',
  'air-slash': 'air_slash',
  'brave-bird': 'brave_bird',
  roost: 'roost',
  confusion: 'confusion',
  psychic: 'psychic',
  'calm-mind': 'calm_mind',
  'nasty-plot': 'nasty_plot',
  'bug-bite': 'bug_bite',
  'bug-buzz': 'bug_buzz',
  'quiver-dance': 'quiver_dance',
  'rock-throw': 'rock_throw',
  'rock-slide': 'rock_slide',
  'stone-edge': 'stone_edge',
  'shadow-ball': 'shadow_ball',
  'shadow-claw': 'shadow_claw',
  curse: 'curse',
  'dragon-claw': 'dragon_claw',
  'dragon-pulse': 'dragon_pulse',
  'dragon-dance': 'dragon_dance',
  'iron-head': 'iron_head',
  'flash-cannon': 'flash_cannon',
  bite: 'bite',
  crunch: 'crunch',
  'dark-pulse': 'dark_pulse',
  'fairy-wind': 'fairy_wind',
  'dazzling-gleam': 'dazzling_gleam',
  moonblast: 'moonblast',
  'play-rough': 'play_rough',
  astonish: 'astonish',
  lick: 'lick',
  'shadow-sneak': 'shadow_sneak',
  'night-shade': 'night_shade',
  hex: 'hex',
  peck: 'peck',
  'drill-peck': 'drill_peck',
  absorb: 'absorb',
  'mega-drain': 'mega_drain',
  'flame-wheel': 'flame_wheel',
  bubble: 'bubble',
  acid: 'acid',
  smog: 'smog',
  'poison-jab': 'poison_jab',
  'rock-smash': 'rock_smash',
  'mach-punch': 'mach_punch',
  'drain-punch': 'drain_punch',
  pursuit: 'pursuit',
  snarl: 'snarl',
  'disarming-voice': 'disarming_voice',
  'draining-kiss': 'draining_kiss',
  'metal-claw': 'metal_claw',
  'powder-snow': 'powder_snow',
  twister: 'twister',
  'dragon-breath': 'dragon_breath',
  'fury-swipes': 'fury_swipes',
  headbutt: 'headbutt',
  swift: 'swift',
  'mud-shot': 'mud_shot',
  bulldoze: 'bulldoze',
  'rock-tomb': 'rock_tomb',
  psybeam: 'psybeam',
  spark: 'spark',
  transform: 'transform',
};

export async function fetchPokemonData(nameOrId: string | number): Promise<PokemonBaseData | null> {
  const key = String(nameOrId).toLowerCase().trim();

  // Check local cache
  if (pokemonCache[key]) {
    return pokemonCache[key];
  }

  // Find in starters database by name if needed
  const localMatch = Object.values(STARTERS_AND_POKEMON_DATABASE).find(
    (p) => p.name.toLowerCase() === key || p.displayName.toLowerCase() === key || p.id === Number(key)
  );
  if (localMatch) {
    pokemonCache[key] = localMatch;
    return localMatch;
  }

  try {
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${key}`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();

    const speciesRes = await fetch(data.species.url);
    const speciesData = speciesRes.ok ? await speciesRes.json() : null;

    const id = data.id;
    const name = data.name;
    const displayName = speciesData
      ? speciesData.names.find((n: any) => n.language.name === 'en' || n.language.name === 'pt-BR')?.name || name
      : name.charAt(0).toUpperCase() + name.slice(1);

    const types: PokemonType[] = data.types.map((t: any) => t.type.name as PokemonType);

    const statsObj = { hp: 45, atk: 45, def: 45, spAtk: 45, spDef: 45, spd: 45 };
    data.stats.forEach((s: any) => {
      if (s.stat.name === 'hp') statsObj.hp = s.base_stat;
      if (s.stat.name === 'attack') statsObj.atk = s.base_stat;
      if (s.stat.name === 'defense') statsObj.def = s.base_stat;
      if (s.stat.name === 'special-attack') statsObj.spAtk = s.base_stat;
      if (s.stat.name === 'special-defense') statsObj.spDef = s.base_stat;
      if (s.stat.name === 'speed') statsObj.spd = s.base_stat;
    });

    // Authoritative classification: only official Legendaries & Mythicals are restricted
    // Pseudo-Legendaries, Ultra Beasts, and Paradox Pokémon are NOT Legendaries
    const cls = getPokemonClassification(id);
    const isLegendaryOrMythical = id >= 1 && id <= 1025
      ? cls.isRestricted
      : (speciesData ? speciesData.is_legendary || speciesData.is_mythical : RESTRICTED_SPECIES_IDS.has(id));
    const isRestricted = isLegendaryOrMythical;

    const evolvesFrom = speciesData ? speciesData.evolves_from_species : null;
    const isStage1Basic = !evolvesFrom;

    // Determine evolution target AND minimum spawn level from local DB + full PokeAPI evolution chain
    let evolutionData = STARTERS_AND_POKEMON_DATABASE[id]?.evolution;
    let minSpawnLevel = getMinSpawnLevel(id);

    if (speciesData?.evolution_chain?.url) {
      try {
        const evoRes = await fetch(speciesData.evolution_chain.url);
        if (evoRes.ok) {
          const evoChain = await evoRes.json();

          // Recursively search full evolution tree (handles branched evolutions like Eevee, Poliwhirl, Ralts, etc.)
          const findNode = (
            node: any,
            inheritedMinLevel: number,
            depth: number
          ): { node: any; requiredMinLevel: number; depth: number } | null => {
            if (!node) return null;
            const speciesUrl = node.species?.url || '';
            const matches = speciesUrl.match(/\/pokemon-species\/(\d+)\//);
            const nodeSpeciesId = matches ? parseInt(matches[1], 10) : 0;

            if (nodeSpeciesId === id || node.species?.name?.toLowerCase() === name.toLowerCase()) {
              return { node, requiredMinLevel: inheritedMinLevel, depth };
            }

            if (Array.isArray(node.evolves_to)) {
              for (const child of node.evolves_to) {
                const detailLevel = child.evolution_details?.find((d: any) => typeof d.min_level === 'number' && d.min_level > 0)?.min_level;
                const nextReq = detailLevel ? Math.max(inheritedMinLevel, detailLevel) : inheritedMinLevel;
                const found = findNode(child, nextReq, depth + 1);
                if (found) return found;
              }
            }
            return null;
          };

          const found = findNode(evoChain.chain, 1, 0);
          if (found) {
            if (found.depth > 0) {
              // Evolved species: require the higher of PokeAPI exact min_level or local authoritative floor
              minSpawnLevel = Math.max(minSpawnLevel, found.requiredMinLevel);
            }
            if (!evolutionData && found.node.evolves_to && found.node.evolves_to.length > 0) {
              const nextEvo = found.node.evolves_to[0];
              const nextUrl = nextEvo.species?.url || '';
              const nextMatches = nextUrl.match(/\/pokemon-species\/(\d+)\//);
              const targetId = nextMatches ? parseInt(nextMatches[1], 10) : id + 1;
              const targetName = nextEvo.species.name;
              const minLevelDetail = nextEvo.evolution_details?.find((d: any) => typeof d.min_level === 'number' && d.min_level > 0)?.min_level;
              if (minLevelDetail) {
                evolutionData = { minLevel: minLevelDetail, targetId, targetName };
              }
            }
          }
        }
      } catch (e) {
        console.warn(`Failed to fetch evolution chain for ${name}:`, e);
      }
    }

    // Check level-up moves from the latest canonical game version group available
    const VERSION_GROUP_PRIORITY = [
      'scarlet-violet',
      'sword-shield',
      'brilliant-diamond-and-shining-pearl',
      'ultra-sun-ultra-moon',
      'sun-moon',
      'omega-ruby-alpha-sapphire',
      'x-y',
      'black-2-white-2',
      'black-white',
      'heartgold-soulsilver',
      'platinum',
      'diamond-pearl',
      'emerald',
      'firered-leafgreen',
    ];

    const availableVersionGroups = new Set<string>();
    data.moves.forEach((m: any) => {
      m.version_group_details.forEach((v: any) => {
        if (v.move_learn_method?.name === 'level-up' && v.version_group?.name) {
          availableVersionGroups.add(v.version_group.name);
        }
      });
    });

    const chosenVersionGroup = VERSION_GROUP_PRIORITY.find((vg) => availableVersionGroups.has(vg)) || null;

    const levelUpMoves: Array<{ level: number; moveId: string }> = [];
    data.moves.forEach((m: any) => {
      const levelDetail = chosenVersionGroup
        ? m.version_group_details.find(
            (v: any) =>
              v.move_learn_method.name === 'level-up' &&
              v.version_group?.name === chosenVersionGroup
          )
        : m.version_group_details.find((v: any) => v.move_learn_method.name === 'level-up');

      if (levelDetail) {
        const moveName = m.move.name;
        const normalizedName = moveName.replace(/-/g, '_');
        const mappedId = MOVE_MAPPING[moveName] || normalizedName;
        if (
          mappedId &&
          !levelUpMoves.some((lm) => lm.moveId === mappedId && lm.level === levelDetail.level_learned_at)
        ) {
          levelUpMoves.push({
            level: levelDetail.level_learned_at,
            moveId: mappedId,
          });
        }
      }
    });

    // Fallback moves if none found
    if (levelUpMoves.length === 0) {
      levelUpMoves.push({ level: 1, moveId: 'tackle' });
    }

    // Sort by level
    levelUpMoves.sort((a, b) => a.level - b.level);

    const baseData: PokemonBaseData = {
      id,
      name,
      displayName,
      types,
      baseStats: statsObj,
      sprites: getSpriteUrls(id, name),
      abilities: data.abilities.map((a: any) => a.ability.name),
      isStage1Basic,
      isRestricted,
      isMythical: cls.isMythical,
      isPseudoLegendary: cls.isPseudoLegendary,
      isUltraBeast: cls.isUltraBeast,
      isParadox: cls.isParadox,
      minSpawnLevel,
      isFinalEvolution: false, // Default
      levelUpMoves,
      baseExp: data.base_experience || 64,
      catchRate: speciesData ? speciesData.capture_rate || 45 : 45,
      evolution: evolutionData,
    };

    // Update national pokedex index entry in memory
    if (NATIONAL_POKEDEX_INDEX[id - 1]) {
      NATIONAL_POKEDEX_INDEX[id - 1].displayName = displayName;
      NATIONAL_POKEDEX_INDEX[id - 1].name = name;
      NATIONAL_POKEDEX_INDEX[id - 1].types = types;
      NATIONAL_POKEDEX_INDEX[id - 1].isStage1Basic = isStage1Basic;
      NATIONAL_POKEDEX_INDEX[id - 1].minSpawnLevel = Math.max(
        NATIONAL_POKEDEX_INDEX[id - 1].minSpawnLevel || 1,
        minSpawnLevel
      );
    }

    pokemonCache[key] = baseData;
    pokemonCache[id] = baseData;
    return baseData;
  } catch (_err) {
    // Network or API offline fallback using National Pokedex Index & Local DB
    const numId = Number(key);
    const dexEntry = NATIONAL_POKEDEX_INDEX.find(
      (e) => e.id === numId || e.name.toLowerCase() === key || e.displayName.toLowerCase() === key
    );

    if (dexEntry) {
      const typeMoves: Record<string, string> = {
        fire: 'ember',
        water: 'water_gun',
        grass: 'vine_whip',
        electric: 'thunder_shock',
        psychic: 'confusion',
        ice: 'ice_shard',
        fighting: 'karate_chop',
        poison: 'poison_sting',
        ground: 'mud_slap',
        flying: 'gust',
        bug: 'bug_bite',
        rock: 'rock_throw',
        ghost: 'shadow_ball',
        dragon: 'dragon_claw',
        steel: 'iron_head',
        dark: 'bite',
        fairy: 'fairy_wind',
        normal: 'tackle',
      };
      const primaryType = dexEntry.types[0] || 'normal';
      const mainMove = typeMoves[primaryType] || 'tackle';

      const rawDisplayName = dexEntry.displayName || dexEntry.name;
      const cleanFormattedName = dexEntry.name && !dexEntry.name.startsWith('pokemon-')
        ? dexEntry.name.split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(' ')
        : rawDisplayName;

      const fallbackData: PokemonBaseData = {
        id: dexEntry.id,
        name: dexEntry.name,
        displayName: rawDisplayName.startsWith('Pokémon #') ? cleanFormattedName : rawDisplayName,
        types: dexEntry.types,
        baseStats: dexEntry.isRestricted
          ? { hp: 100, atk: 110, def: 100, spAtk: 110, spDef: 100, spd: 100 }
          : dexEntry.isPseudoLegendary
          ? { hp: 85, atk: 95, def: 85, spAtk: 95, spDef: 85, spd: 85 }
          : { hp: 60, atk: 60, def: 60, spAtk: 60, spDef: 60, spd: 60 },
        sprites: getSpriteUrls(dexEntry.id, dexEntry.name),
        abilities: ['Overgrow'],
        isStage1Basic: dexEntry.isStage1Basic,
        isRestricted: dexEntry.isRestricted,
        isMythical: dexEntry.isMythical,
        isPseudoLegendary: dexEntry.isPseudoLegendary,
        isUltraBeast: dexEntry.isUltraBeast,
        isParadox: dexEntry.isParadox,
        minSpawnLevel: dexEntry.minSpawnLevel,
        isFinalEvolution: false,
        levelUpMoves: [
          { level: 1, moveId: 'tackle' },
          { level: 5, moveId: mainMove },
          { level: 12, moveId: 'quick_attack' },
          { level: 25, moveId: 'hyper_beam' },
        ],
        baseExp: dexEntry.isRestricted ? 250 : 100,
        catchRate: dexEntry.isRestricted ? 3 : 45,
      };

      pokemonCache[key] = fallbackData;
      pokemonCache[dexEntry.id] = fallbackData;
      return fallbackData;
    }

    // Ultimate local database fallback (Bulbasaur)
    return STARTERS_AND_POKEMON_DATABASE[1];
  }
}

export function getAllBundledStarters(): PokemonBaseData[] {
  return Object.values(STARTERS_AND_POKEMON_DATABASE).filter(
    (p) => p.isStage1Basic && !p.isRestricted
  );
}

const canonicalLearnsetCache: Record<number, Array<{ level: number; moveId: string }>> = {};

const LEARNSET_VERSION_PRIORITY = [
  'scarlet-violet',
  'sword-shield',
  'brilliant-diamond-and-shining-pearl',
  'ultra-sun-ultra-moon',
  'sun-moon',
  'omega-ruby-alpha-sapphire',
  'x-y',
  'black-2-white-2',
  'black-white',
  'heartgold-soulsilver',
  'platinum',
  'diamond-pearl',
  'emerald',
  'firered-leafgreen',
];

const CACHED_MOVES_STORAGE_KEY = 'cached_official_moves_v1';

// Hydrate any previously fetched official PokéAPI moves from localStorage
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    const raw = window.localStorage.getItem(CACHED_MOVES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (!MOVES_DATABASE[k] && v && typeof v === 'object') {
            MOVES_DATABASE[k] = v as any;
          }
        }
      }
    }
  }
} catch {
  // ignore localStorage errors
}

const persistCachedMove = (moveId: string, moveObj: any) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(CACHED_MOVES_STORAGE_KEY);
    const current = raw ? JSON.parse(raw) : {};
    current[moveId] = moveObj;
    window.localStorage.setItem(CACHED_MOVES_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage quota errors
  }
};

/**
 * Fetches and caches real official move stats from PokéAPI into MOVES_DATABASE
 * so any level-up move works faithfully in battle (type, power, category, accuracy, PP).
 */
export async function ensureMoveDetailsCached(moveId: string): Promise<void> {
  if (!moveId || MOVES_DATABASE[moveId]) return;
  const apiSlug = moveId.replace(/_/g, '-');
  try {
    const res = await fetch(`https://pokeapi.co/api/v2/move/${apiSlug}`);
    if (!res.ok) return;
    const data = await res.json();

    const enName =
      data.names?.find((n: any) => n.language?.name === 'en')?.name ||
      apiSlug
        .split('-')
        .map((s: string) => s.charAt(0).toUpperCase() + s.slice(1))
        .join(' ');
    const moveType = (data.type?.name || 'normal') as PokemonType;
    const dmgClass = data.damage_class?.name;
    const category: 'physical' | 'special' | 'status' =
      dmgClass === 'special' ? 'special' : dmgClass === 'status' ? 'status' : 'physical';
    const power = typeof data.power === 'number' ? data.power : 0;
    const accuracy = typeof data.accuracy === 'number' ? data.accuracy : 101;
    const pp = typeof data.pp === 'number' && data.pp > 0 ? data.pp : 15;
    const priority = typeof data.priority === 'number' ? data.priority : 0;

    const moveObj = {
      id: moveId,
      name: enName,
      type: moveType,
      category,
      power,
      accuracy,
      pp,
      maxPp: pp,
      priority,
      description: `Golpe oficial do tipo ${moveType.toUpperCase()} (${category}).`,
    };
    MOVES_DATABASE[moveId] = moveObj;
    persistCachedMove(moveId, moveObj);
  } catch {
    // Graceful offline fallback handled by getMove(moveId)
  }
}

/**
 * Returns the canonical level-up learnset for a species (fetches from PokéAPI once and caches).
 */
export async function getCanonicalLevelUpLearnset(
  pokedexId: number
): Promise<Array<{ level: number; moveId: string }>> {
  if (canonicalLearnsetCache[pokedexId]) {
    return canonicalLearnsetCache[pokedexId];
  }

  try {
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokedexId}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();

    const availableVGs = new Set<string>();
    data.moves.forEach((m: any) => {
      m.version_group_details.forEach((v: any) => {
        if (v.move_learn_method?.name === 'level-up' && v.version_group?.name) {
          availableVGs.add(v.version_group.name);
        }
      });
    });

    const chosenVG = LEARNSET_VERSION_PRIORITY.find((vg) => availableVGs.has(vg)) || null;
    const learnset: Array<{ level: number; moveId: string }> = [];

    data.moves.forEach((m: any) => {
      const detail = chosenVG
        ? m.version_group_details.find(
            (v: any) =>
              v.move_learn_method?.name === 'level-up' &&
              v.version_group?.name === chosenVG
          )
        : m.version_group_details.find((v: any) => v.move_learn_method?.name === 'level-up');
      if (detail) {
        const moveName = m.move.name;
        const normalized = MOVE_MAPPING[moveName] || moveName.replace(/-/g, '_');
        if (
          normalized &&
          !learnset.some((lm) => lm.moveId === normalized && lm.level === detail.level_learned_at)
        ) {
          learnset.push({ level: detail.level_learned_at, moveId: normalized });
        }
      }
    });

    learnset.sort((a, b) => a.level - b.level);
    if (learnset.length > 0) {
      canonicalLearnsetCache[pokedexId] = learnset;
      return learnset;
    }
  } catch {
    // Fall back to local cache if offline
  }

  const fallback =
    pokemonCache[pokedexId]?.levelUpMoves ||
    STARTERS_AND_POKEMON_DATABASE[pokedexId]?.levelUpMoves ||
    [];
  canonicalLearnsetCache[pokedexId] = fallback;
  return fallback;
}

/**
 * Returns all canonical moves learned strictly between (fromLevel, toLevel]
 * and ensures their official metadata is cached in MOVES_DATABASE.
 */
export async function getLevelUpMovesForRange(
  pokedexId: number,
  fromLevel: number,
  toLevel: number,
  includeEvolutionMove = false
): Promise<Array<{ level: number; moveId: string }>> {
  const learnset = await getCanonicalLevelUpLearnset(pokedexId);
  const learned = learnset.filter(
    (m) => (m.level > fromLevel && m.level <= toLevel) || (includeEvolutionMove && m.level === 0)
  );
  // Deduplicate keeping order
  const unique: Array<{ level: number; moveId: string }> = [];
  for (const m of learned) {
    if (!unique.some((u) => u.moveId === m.moveId)) {
      unique.push(m);
    }
  }
  await Promise.all(unique.map((m) => ensureMoveDetailsCached(m.moveId)));
  return unique;
}
