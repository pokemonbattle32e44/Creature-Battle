export type PokemonType =
  | 'normal'
  | 'fire'
  | 'water'
  | 'grass'
  | 'electric'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'steel'
  | 'dark'
  | 'fairy';

export type MoveCategory = 'physical' | 'special' | 'status';

export type StatusAilment =
  | 'none'
  | 'paralyzed'
  | 'burned'
  | 'poisoned'
  | 'badly_poisoned'
  | 'asleep'
  | 'frozen'
  | 'confused';

export type StatName = 'hp' | 'atk' | 'def' | 'spAtk' | 'spDef' | 'spd' | 'accuracy' | 'evasion';

export type WeatherType = 'none' | 'sun' | 'rain' | 'sandstorm' | 'snow';

export type TerrainType = 'none' | 'electric' | 'grassy' | 'misty' | 'psychic';

export interface StatStages {
  atk: number;
  def: number;
  spAtk: number;
  spDef: number;
  spd: number;
  accuracy: number;
  evasion: number;
}

export interface StatChange {
  stat: 'atk' | 'def' | 'spAtk' | 'spDef' | 'spd' | 'accuracy' | 'evasion';
  target: 'user' | 'target';
  stages: number; // e.g. +1, +2, -1
  chance?: number; // 1-100 percentage
}

export interface Move {
  id: string;
  name: string;
  type: PokemonType;
  category: MoveCategory;
  power: number; // 0 for status
  accuracy: number; // 100, 95, 90 etc. (101 or 0 for bypass)
  pp: number;
  maxPp: number;
  description: string;
  priority?: number; // default 0
  drainRatio?: number; // e.g. 0.5 for Giga Drain, -0.25 for recoil
  statChanges?: StatChange[];
  statusEffect?: {
    status: StatusAilment;
    target: 'user' | 'target';
    chance?: number;
  };
  volatileEffect?: {
    effect:
      | 'confusion'
      | 'flinch'
      | 'attract'
      | 'substitute'
      | 'reflect'
      | 'light_screen'
      | 'aurora_veil'
      | 'leech_seed'
      | 'taunt'
      | 'encore'
      | 'protect'
      | 'curse'
      | 'transform';
    target?: 'user' | 'target';
    chance?: number;
  };
  weatherEffect?: WeatherType;
  terrainEffect?: TerrainType;
  healPercent?: number; // 50 for Recover
  minHits?: number;
  maxHits?: number;
  critRatio?: number; // higher critical hit ratio
}

export interface MoveInstance {
  moveId: string;
  pp: number;
  maxPp: number;
}

export interface PokemonBaseData {
  id: number;
  name: string;
  displayName: string;
  types: PokemonType[];
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spAtk: number;
    spDef: number;
    spd: number;
  };
  sprites: {
    front: string;
    back: string;
    animatedFront?: string;
    animatedBack?: string;
    artwork?: string;
  };
  abilities: string[];
  isStage1Basic: boolean;
  isRestricted: boolean; // Officially Legendary or Mythical only (not Pseudo, Ultra Beast, or Paradox)
  isMythical?: boolean;
  isPseudoLegendary?: boolean;
  isUltraBeast?: boolean;
  isParadox?: boolean;
  minSpawnLevel?: number; // Minimum level required to encounter this evolved species in the wild
  isFinalEvolution: boolean;
  evolution?: {
    minLevel?: number;
    item?: string;
    targetId: number;
    targetName: string;
  };
  levelUpMoves: Array<{ level: number; moveId: string }>;
  learnableTms?: string[];
  baseExp: number;
  catchRate: number;
}

export type PokemonNature =
  | 'Hardy'
  | 'Lonely'
  | 'Brave'
  | 'Adamant'
  | 'Naughty'
  | 'Bold'
  | 'Docile'
  | 'Relaxed'
  | 'Impish'
  | 'Lax'
  | 'Timid'
  | 'Hasty'
  | 'Serious'
  | 'Jolly'
  | 'Naive'
  | 'Modest'
  | 'Mild'
  | 'Quiet'
  | 'Bashful'
  | 'Rash'
  | 'Calm'
  | 'Gentle'
  | 'Sassy'
  | 'Careful'
  | 'Quirky';

export interface IVs {
  hp: number;
  atk: number;
  def: number;
  spAtk: number;
  spDef: number;
  spd: number;
}

export interface EVs {
  hp: number;
  atk: number;
  def: number;
  spAtk: number;
  spDef: number;
  spd: number;
}

export interface MegaEvolutionConfig {
  id: string; // e.g. 'charizard-mega-x'
  name: string; // 'Charizard Mega X'
  baseSpeciesId: number; // 6
  requiredMegaStone: string; // 'charizardite_x'
  types: PokemonType[];
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spAtk: number;
    spDef: number;
    spd: number;
  };
  ability: string;
  sprites: {
    front: string;
    back: string;
    animatedFront?: string;
    animatedBack?: string;
  };
}

export interface PokemonInstance {
  instanceId: string;
  pokedexId: number;
  name: string;
  displayName: string;
  nickname?: string;
  level: number;
  currentHp: number;
  maxHp: number;
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spAtk: number;
    spDef: number;
    spd: number;
  };
  calculatedStats: {
    hp: number;
    atk: number;
    def: number;
    spAtk: number;
    spDef: number;
    spd: number;
  };
  statStages: StatStages;
  types: PokemonType[];
  moves: MoveInstance[];
  status: StatusAilment;
  statusTurns?: number;
  toxicCounter?: number;
  confused?: boolean;
  confusedTurns?: number;
  flinched?: boolean;
  protected?: boolean;
  substituteHp?: number;
  leeched?: boolean;
  exp: number;
  expToNext: number;
  heldItem?: string;
  ability: string;
  disguiseBroken?: boolean;
  isDisguisedGhost?: boolean;
  isDisguisedMissingNo?: boolean;
  isBossGhost?: boolean;
  isBossMissingNo?: boolean;
  sprites: {
    front: string;
    back: string;
    animatedFront?: string;
    animatedBack?: string;
    artwork?: string;
  };
  isShiny?: boolean;
  isPseudoLegendary?: boolean;
  isRestricted?: boolean;
  isMythical?: boolean;
  isUltraBeast?: boolean;
  isParadox?: boolean;
  evolution?: {
    minLevel?: number;
    item?: string;
    targetId: number;
    targetName: string;
  };
  // Advanced Competitve Stats (Gen 6-9)
  nature?: PokemonNature;
  ivs?: IVs;
  evs?: EVs;
  // Terastallization (Gen 9)
  teraType?: PokemonType;
  isTerastallized?: boolean;
  // Mega Evolution (Gen 6/7)
  isMega?: boolean;
  megaFormId?: string;
  originalFormBeforeMega?: {
    name: string;
    displayName: string;
    types: PokemonType[];
    baseStats: {
      hp: number;
      atk: number;
      def: number;
      spAtk: number;
      spDef: number;
      spd: number;
    };
    sprites: {
      front: string;
      back: string;
      animatedFront?: string;
      animatedBack?: string;
      artwork?: string;
    };
    ability: string;
  };
  // Dynamax / Gigantamax (Gen 8) & Titan Raid Bosses
  canDynamax?: boolean; // Only Pokémon caught in Dynamax Raids can Dynamax
  isGigantamax?: boolean; // Uses verified Gmax sprite when Dynamaxing
  isTitan?: boolean; // Boosted HP/ATK Titan Raid Pokémon (cannot Dynamax)
  isDynamax?: boolean;
  dynamaxTurnsLeft?: number;
  originalHpBeforeDynamax?: {
    maxHp: number;
    currentHp: number;
    sprites?: {
      front: string;
      back: string;
      animatedFront?: string;
      animatedBack?: string;
      artwork?: string;
    };
  };
  // For Transform move (Ditto)
  transformed?: {
    originalPokedexId: number;
    originalName: string;
    originalTypes: PokemonType[];
    originalSprites: any;
    originalMoves: MoveInstance[];
    originalBaseStats: any;
    originalCalculatedStats: any;
  };
}

export type BiomeType =
  | 'forest'
  | 'ocean'
  | 'plain'
  | 'desert'
  | 'cave'
  | 'mountain'
  | 'volcano'
  | 'swamp'
  | 'ruins';

export interface BiomeConfig {
  id: BiomeType;
  name: string;
  description: string;
  themeColor: string;
  icon: string;
  backgroundGradient: string;
  groundGradient: string;
  particleType: 'leaves' | 'bubbles' | 'dust' | 'sand' | 'spores' | 'snow' | 'embers' | 'mist' | 'runes';
  minLevel: number;
  maxLevel: number;
  encounterPool: Array<{
    id: number;
    name: string;
    weight: number;
  }>;
}

export interface GameEvent {
  id: string;
  name: string;
  description: string;
  bannerUrl?: string;
  startDate: string; // ISO
  endDate: string; // ISO
  active: boolean;
  spawnBoosts: Record<string, number>; // e.g. { "25": 200 } for +200% pikachu
  boostedSpeciesBiomes?: BiomeType[]; // specific areas/biomes where the boosted species appears
  shinyMultiplier: number; // e.g. 2.0 = 2x shiny chance
  expMultiplier: number; // e.g. 1.5 = +50% exp
  moneyMultiplier: number; // e.g. 2.0 = 2x pokedollars
  itemDropMultiplier: number; // e.g. 2.0
  targetBiomes?: BiomeType[]; // if empty/undefined, applies to all
  allowRestrictedSpawns?: boolean; // allow Legendary/Mythical wild spawns
  allowInAllBiomes?: boolean; // allow boosted species to appear in ANY biome (water, cave, etc.)
  createdAt?: string;
  createdBy?: string;
}

export interface BroadcastEncounter {
  id?: string;
  speciesId: number;
  speciesName: string;
  level: number;
  isShiny: boolean;
  active: boolean;
  createdBy: string;
  createdAt: string;
  broadcastNumber: number;
  targetPlayerIds?: string[]; // If set, only these selected online players receive it!
  targetCount?: number;
}

export interface GameMission {
  id: string;
  title: string;
  description: string;
  category: 'daily' | 'battle' | 'capture' | 'special';
  targetType: 'win_battles' | 'catch_pokemon' | 'level_up' | 'super_effective' | 'defeat_species';
  targetValue: number;
  targetSpeciesId?: number;
  rewardType: 'battle_pass_xp' | 'ball' | 'money' | 'pokemon_encounter';
  rewardAmount?: number;
  rewardItemId?: string;
  rewardPokemonId?: number;
  rewardPokemonLevel?: number;
  active: boolean;
  createdAt: string;
  createdBy?: string;
}

export function formatPokedexId(id?: number, name?: string): string {
  if (name?.toLowerCase() === 'ghost' || id === 9999 || id === 666 && name?.toLowerCase() === 'ghost') {
    return '#???';
  }
  if (name?.toLowerCase() === 'missingno' || id === 0) {
    return '#???';
  }
  if (!id) return '#???';
  return `#${String(id).padStart(3, '0')}`;
}

export interface Item {
  id: string;
  name: string;
  category: 'ball' | 'medicine' | 'battle' | 'candy' | 'tm' | 'repel' | 'incense' | 'mega_stone' | 'key_item';
  price: number;
  description: string;
  sprite: string;
  tmMoveId?: string; // For TMs
  ballMultiplier?: number;
  healAmount?: number; // 20 for Potion, 999 for Max Potion
  healPpAmount?: number;
  cureStatus?: StatusAilment[] | 'all';
  isRevive?: boolean;
  statBoost?: { stat: keyof StatStages; stages: number };
  incenseType?: PokemonType;
  incenseSpecial?: 'shiny' | 'pseudo' | 'legendary' | 'ghost_curse' | 'missingno_glitch';
  megaStoneForSpeciesId?: number;
  megaStoneFormId?: string;
}

export interface UserSaveData {
  party: PokemonInstance[];
  pcBox?: PokemonInstance[];
  pokedollars: number;
  inventory: Record<string, number>;
  activeIncense?: string | null;
  incenseTimers?: Record<string, number>;
  unlockedBadges?: number;
  battlesWon: number;
  pokemonCaught: number;
  pokedexSeen?: number[];
  pokedexCaught?: number[];
  lastSavedAt: string;
  // Biome & Tera additions
  currentBiome?: BiomeType;
  battleCountInBiome?: number;
  battlesPerRotation?: number;
  teraOrbCharged?: boolean;
  // Battle Pass & Missions
  battlePassXp?: number;
  claimedBattlePassTiers?: number[];
  pendingBattlePassEncounters?: PokemonInstance[];
  missionProgress?: Record<string, { current: number; completed: boolean; claimed: boolean }>;
  // Raids
  raidCooldownUntil?: number;
  lockedRaidRoll?: RaidLockedRoll | null;
}

export interface RaidScheduleEntry {
  speciesId: number;
  speciesName: string;
  isMega?: boolean;
  megaFormId?: string;
  isDynamax?: boolean;
  isTitan?: boolean;
  level: number;
  hpMultiplier: number;
  atkMultiplier: number;
  cooldownMinutes: number;
  shinyChance?: number;
  rewardMegaStoneId?: string;
}

export interface RaidDailyConfig {
  mode: 'daily' | 'timed';
  activePool: RaidScheduleEntry[];
  excludedSpeciesIds?: number[]; // Species banned/removed from appearing in raids today
  excludedDateKey?: string; // YYYY-MM-DD key so daily removals reset automatically next day
  startsAt?: string;
  endsAt?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface RaidLockedRoll {
  speciesId: number;
  speciesName: string;
  isMega: boolean;
  megaFormId?: string;
  isDynamax?: boolean;
  isTitan?: boolean;
  level: number;
  isShiny: boolean;
  hpMultiplier: number;
  atkMultiplier: number;
  cooldownMinutes: number;
  rewardMegaStoneId?: string;
  rolledAt: string;
}

export interface RaidParticipant {
  uid: string;
  nickname: string;
  avatar: string;
  team: PokemonInstance[];
  activeIndex: number;
  ready: boolean;
  pendingAction?: { type: 'move' | 'switch'; moveId?: string; switchIndex?: number; usedMega?: boolean; usedDynamax?: boolean } | null;
  defeated?: boolean;
  megaUsed?: boolean;
  dynamaxUsed?: boolean;
  damageDealt: number;
  captured?: boolean;
  rewardsClaimed?: boolean;
}

export interface RaidRoom {
  id: string;
  hostUid: string;
  hostNickname: string;
  boss: PokemonInstance;
  bossMaxHp: number;
  bossCurrentHp: number;
  hpMultiplier: number;
  atkMultiplier: number;
  isMegaRaid: boolean;
  megaFormId?: string;
  isDynamaxRaid?: boolean;
  isTitanRaid?: boolean;
  rewardMegaStoneId?: string;
  cooldownMinutes: number;
  maxPlayers: number;
  participants: Record<string, RaidParticipant>;
  participantOrder: string[];
  invitedUids: string[];
  status: 'lobby' | 'battle' | 'capture' | 'finished' | 'cancelled';
  lobbyExpiresAt: number;
  phase: 'players_turn' | 'boss_turn' | 'capture';
  turn: number;
  logs: string[];
  lastBossAction?: {
    mode: 'single' | 'aoe';
    targetUid?: string;
    targetNickname?: string;
    moveName: string;
    damage: number;
    turn: number;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface RaidInvite {
  id?: string;
  raidId: string;
  bossName: string;
  bossSpeciesId: number;
  bossIsMega: boolean;
  bossMegaFormId?: string;
  bossIsDynamax?: boolean;
  bossIsTitan?: boolean;
  fromUid: string;
  fromNickname: string;
  toUid: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

