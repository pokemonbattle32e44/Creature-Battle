import { Move, PokemonInstance, PokemonType, StatStages } from '../types/pokemon';

/** Classic shiny odds from Gen 6+ main series games (1 / 4096). */
export const CLASSIC_SHINY_RATE = 1 / 4096;

/** Dynamax lasts 3 turns in Pokémon Sword & Shield. */
export const DYNAMAX_DURATION_TURNS = 3;

/** At max Dynamax level (from Raid battles), HP is doubled (2.0x). */
export const DYNAMAX_HP_MULTIPLIER = 2.0;

const POKEAPI_SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

export interface GigantamaxFormInfo {
  baseSpeciesId: number;
  formId: number;
  name: string;
  hasShowdownBack: boolean;
}

/**
 * Verified PokeAPI Gigantamax form IDs (all 34 checked with HTTP 200 for
 * showdown front GIF, static PNG, and official artwork).
 */
export const GIGANTAMAX_FORMS: Record<number, GigantamaxFormInfo> = {
  3: { baseSpeciesId: 3, formId: 10195, name: 'Gigantamax Venusaur', hasShowdownBack: false },
  6: { baseSpeciesId: 6, formId: 10196, name: 'Gigantamax Charizard', hasShowdownBack: true },
  9: { baseSpeciesId: 9, formId: 10197, name: 'Gigantamax Blastoise', hasShowdownBack: false },
  12: { baseSpeciesId: 12, formId: 10198, name: 'Gigantamax Butterfree', hasShowdownBack: true },
  25: { baseSpeciesId: 25, formId: 10199, name: 'Gigantamax Pikachu', hasShowdownBack: true },
  52: { baseSpeciesId: 52, formId: 10200, name: 'Gigantamax Meowth', hasShowdownBack: true },
  68: { baseSpeciesId: 68, formId: 10201, name: 'Gigantamax Machamp', hasShowdownBack: true },
  94: { baseSpeciesId: 94, formId: 10202, name: 'Gigantamax Gengar', hasShowdownBack: true },
  99: { baseSpeciesId: 99, formId: 10203, name: 'Gigantamax Kingler', hasShowdownBack: true },
  131: { baseSpeciesId: 131, formId: 10204, name: 'Gigantamax Lapras', hasShowdownBack: true },
  133: { baseSpeciesId: 133, formId: 10205, name: 'Gigantamax Eevee', hasShowdownBack: true },
  143: { baseSpeciesId: 143, formId: 10206, name: 'Gigantamax Snorlax', hasShowdownBack: true },
  569: { baseSpeciesId: 569, formId: 10207, name: 'Gigantamax Garbodor', hasShowdownBack: true },
  809: { baseSpeciesId: 809, formId: 10208, name: 'Gigantamax Melmetal', hasShowdownBack: true },
  812: { baseSpeciesId: 812, formId: 10209, name: 'Gigantamax Rillaboom', hasShowdownBack: false },
  815: { baseSpeciesId: 815, formId: 10210, name: 'Gigantamax Cinderace', hasShowdownBack: false },
  818: { baseSpeciesId: 818, formId: 10211, name: 'Gigantamax Inteleon', hasShowdownBack: false },
  823: { baseSpeciesId: 823, formId: 10212, name: 'Gigantamax Corviknight', hasShowdownBack: true },
  826: { baseSpeciesId: 826, formId: 10213, name: 'Gigantamax Orbeetle', hasShowdownBack: true },
  834: { baseSpeciesId: 834, formId: 10214, name: 'Gigantamax Drednaw', hasShowdownBack: true },
  839: { baseSpeciesId: 839, formId: 10215, name: 'Gigantamax Coalossal', hasShowdownBack: true },
  841: { baseSpeciesId: 841, formId: 10216, name: 'Gigantamax Flapple', hasShowdownBack: true },
  842: { baseSpeciesId: 842, formId: 10217, name: 'Gigantamax Appletun', hasShowdownBack: true },
  844: { baseSpeciesId: 844, formId: 10218, name: 'Gigantamax Sandaconda', hasShowdownBack: true },
  849: { baseSpeciesId: 849, formId: 10219, name: 'Gigantamax Toxtricity', hasShowdownBack: true },
  851: { baseSpeciesId: 851, formId: 10220, name: 'Gigantamax Centiskorch', hasShowdownBack: true },
  858: { baseSpeciesId: 858, formId: 10221, name: 'Gigantamax Hatterene', hasShowdownBack: true },
  861: { baseSpeciesId: 861, formId: 10222, name: 'Gigantamax Grimmsnarl', hasShowdownBack: true },
  869: { baseSpeciesId: 869, formId: 10223, name: 'Gigantamax Alcremie', hasShowdownBack: true },
  879: { baseSpeciesId: 879, formId: 10224, name: 'Gigantamax Copperajah', hasShowdownBack: true },
  884: { baseSpeciesId: 884, formId: 10225, name: 'Gigantamax Duraludon', hasShowdownBack: true },
  892: { baseSpeciesId: 892, formId: 10226, name: 'Gigantamax Urshifu', hasShowdownBack: false },
};

export function getGigantamaxInfo(speciesId: number): GigantamaxFormInfo | null {
  return GIGANTAMAX_FORMS[speciesId] || null;
}

export function getGigantamaxSprites(
  speciesId: number,
  isShiny = false,
  fallbackSprites?: PokemonInstance['sprites']
): PokemonInstance['sprites'] | null {
  const info = getGigantamaxInfo(speciesId);
  if (!info) return null;
  const shinyPath = isShiny ? 'shiny/' : '';
  const front = `${POKEAPI_SPRITE_BASE}/other/showdown/${shinyPath}${info.formId}.gif`;
  const back = info.hasShowdownBack
    ? `${POKEAPI_SPRITE_BASE}/other/showdown/back/${shinyPath}${info.formId}.gif`
    : fallbackSprites?.back || `${POKEAPI_SPRITE_BASE}/back/${shinyPath}${speciesId}.png`;
  const artwork = `${POKEAPI_SPRITE_BASE}/other/official-artwork/${shinyPath}${info.formId}.png`;

  return {
    front,
    back,
    animatedFront: front,
    animatedBack: back,
    artwork,
  };
}

export interface MaxMoveMeta {
  name: string;
  power: number;
  effectText: string;
  statChange?: {
    stat: keyof StatStages;
    stages: number;
    target: 'user' | 'target';
  };
  isGuard?: boolean;
}

const MAX_MOVE_BY_TYPE: Record<PokemonType, { name: string; effectText: string; statChange?: MaxMoveMeta['statChange'] }> = {
  normal: { name: 'Max Strike', effectText: '-1 Vel. alvo', statChange: { stat: 'spd', stages: -1, target: 'target' } },
  fire: { name: 'Max Flare', effectText: 'Chamas intensas' },
  water: { name: 'Max Geyser', effectText: 'Onda gigante' },
  grass: { name: 'Max Overgrowth', effectText: 'Solo revitalizante' },
  electric: { name: 'Max Lightning', effectText: 'Descarga elétrica' },
  fighting: { name: 'Max Knuckle', effectText: '+1 Atk usuário', statChange: { stat: 'atk', stages: 1, target: 'user' } },
  flying: { name: 'Max Airstream', effectText: '+1 Vel. usuário', statChange: { stat: 'spd', stages: 1, target: 'user' } },
  poison: { name: 'Max Ooze', effectText: '+1 At.Esp usuário', statChange: { stat: 'spAtk', stages: 1, target: 'user' } },
  ground: { name: 'Max Quake', effectText: '+1 Def.Esp usuário', statChange: { stat: 'spDef', stages: 1, target: 'user' } },
  steel: { name: 'Max Steelspike', effectText: '+1 Def usuário', statChange: { stat: 'def', stages: 1, target: 'user' } },
  psychic: { name: 'Max Mindstorm', effectText: 'Onda psíquica' },
  ghost: { name: 'Max Phantasm', effectText: '-1 Def alvo', statChange: { stat: 'def', stages: -1, target: 'target' } },
  dark: { name: 'Max Darkness', effectText: '-1 Def.Esp alvo', statChange: { stat: 'spDef', stages: -1, target: 'target' } },
  dragon: { name: 'Max Wyrmwind', effectText: '-1 Atk alvo', statChange: { stat: 'atk', stages: -1, target: 'target' } },
  bug: { name: 'Max Flutterby', effectText: '-1 At.Esp alvo', statChange: { stat: 'spAtk', stages: -1, target: 'target' } },
  rock: { name: 'Max Rockfall', effectText: 'Chuva de rochas' },
  ice: { name: 'Max Hailstorm', effectText: 'Tempestade glacial' },
  fairy: { name: 'Max Starfall', effectText: 'Luz estelar' },
};

/** Official-inspired Max Move base power scaling from the original move's power. */
export function getMaxMovePower(baseMove: Move): number {
  if (baseMove.category === 'status' || !baseMove.power || baseMove.power <= 0) return 0;
  const isBuffType = baseMove.type === 'fighting' || baseMove.type === 'poison';
  const p = baseMove.power;
  if (isBuffType) {
    if (p <= 45) return 70;
    if (p <= 55) return 75;
    if (p <= 65) return 80;
    if (p <= 75) return 85;
    if (p <= 100) return 90;
    if (p <= 110) return 95;
    return 100;
  }
  if (p <= 45) return 90;
  if (p <= 55) return 100;
  if (p <= 65) return 110;
  if (p <= 75) return 120;
  if (p <= 100) return 130;
  if (p <= 110) return 140;
  return 150;
}

export function getMaxMoveMeta(baseMove: Move): MaxMoveMeta {
  if (baseMove.category === 'status' || !baseMove.power || baseMove.power <= 0) {
    return {
      name: 'Max Guard',
      power: 0,
      effectText: 'Protege neste turno',
      isGuard: true,
    };
  }
  const typeMeta = MAX_MOVE_BY_TYPE[baseMove.type] || MAX_MOVE_BY_TYPE.normal;
  return {
    name: typeMeta.name,
    power: getMaxMovePower(baseMove),
    effectText: typeMeta.effectText,
    statChange: typeMeta.statChange,
  };
}

/**
 * Scales a Pokémon up into Dynamax (or Gigantamax if its species has a verified Gmax sprite).
 * Doubles Max HP & scales Current HP proportionally; lasts 3 turns.
 */
export function applyDynamax(pokemon: PokemonInstance): PokemonInstance {
  if (pokemon.isDynamax || pokemon.isMega) return pokemon;
  const ratio = pokemon.maxHp > 0 ? pokemon.currentHp / pokemon.maxHp : 1;
  const newMaxHp = Math.max(2, Math.round(pokemon.maxHp * DYNAMAX_HP_MULTIPLIER));
  const newCurrentHp = pokemon.currentHp > 0 ? Math.max(1, Math.round(newMaxHp * ratio)) : 0;

  const gmaxSprites = getGigantamaxSprites(pokemon.pokedexId, pokemon.isShiny, pokemon.sprites);

  return {
    ...pokemon,
    maxHp: newMaxHp,
    currentHp: newCurrentHp,
    calculatedStats: {
      ...pokemon.calculatedStats,
      hp: newMaxHp,
    },
    isDynamax: true,
    isGigantamax: Boolean(gmaxSprites),
    dynamaxTurnsLeft: DYNAMAX_DURATION_TURNS,
    flinched: false, // Dynamax Pokémon cannot flinch
    originalHpBeforeDynamax: {
      maxHp: pokemon.maxHp,
      currentHp: pokemon.currentHp,
      sprites: { ...pokemon.sprites },
    },
    sprites: gmaxSprites ? { ...pokemon.sprites, ...gmaxSprites } : pokemon.sprites,
  };
}

/**
 * Reverts Dynamax back to normal HP ratio and base sprites.
 */
export function revertDynamax(pokemon: PokemonInstance): PokemonInstance {
  if (!pokemon.isDynamax) return pokemon;
  const orig = pokemon.originalHpBeforeDynamax;
  const ratio = pokemon.maxHp > 0 ? pokemon.currentHp / pokemon.maxHp : 0;
  const restoredMaxHp = orig?.maxHp || Math.max(1, Math.round(pokemon.maxHp / DYNAMAX_HP_MULTIPLIER));
  const restoredCurrentHp =
    pokemon.currentHp > 0 ? Math.max(1, Math.min(restoredMaxHp, Math.round(restoredMaxHp * ratio))) : 0;

  return {
    ...pokemon,
    maxHp: restoredMaxHp,
    currentHp: restoredCurrentHp,
    calculatedStats: {
      ...pokemon.calculatedStats,
      hp: restoredMaxHp,
    },
    isDynamax: false,
    dynamaxTurnsLeft: 0,
    sprites: orig?.sprites ? { ...orig.sprites } : pokemon.sprites,
    originalHpBeforeDynamax: undefined,
  };
}

/** Applies the Max Move secondary stat stage change (+1/-1) cleanly. */
export function applyMaxMoveStatBonus(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  meta: MaxMoveMeta
): { attacker: PokemonInstance; defender: PokemonInstance; note: string } {
  if (!meta.statChange) return { attacker, defender, note: '' };
  const { stat, stages, target } = meta.statChange;
  const labelMap: Record<keyof StatStages, string> = {
    atk: 'Ataque',
    def: 'Defesa',
    spAtk: 'At. Especial',
    spDef: 'Def. Especial',
    spd: 'Velocidade',
    accuracy: 'Precisão',
    evasion: 'Evasão',
  };
  const label = labelMap[stat] || stat;
  if (target === 'user') {
    const nextVal = Math.max(-6, Math.min(6, (attacker.statStages[stat] || 0) + stages));
    return {
      attacker: { ...attacker, statStages: { ...attacker.statStages, [stat]: nextVal } },
      defender,
      note: ` (+1 ${label}!)`,
    };
  }
  const nextVal = Math.max(-6, Math.min(6, (defender.statStages[stat] || 0) + stages));
  return {
    attacker,
    defender: { ...defender, statStages: { ...defender.statStages, [stat]: nextVal } },
    note: ` (-1 ${label} no alvo!)`,
  };
}
