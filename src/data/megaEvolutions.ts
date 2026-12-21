import { MegaEvolutionConfig, PokemonType } from '../types/pokemon';

export const MEGA_EVOLUTIONS: Record<string, MegaEvolutionConfig> = {
  // Venusaur Mega
  'venusaur-mega': {
    id: 'venusaur-mega',
    name: 'Mega Venusaur',
    baseSpeciesId: 3,
    requiredMegaStone: 'venusaurite',
    types: ['grass', 'poison'],
    baseStats: {
      hp: 80,
      atk: 100,
      def: 123,
      spAtk: 122,
      spDef: 120,
      spd: 80,
    },
    ability: 'Thick Fat',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10033.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10033.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10033.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10033.gif',
    },
  },

  // Charizard Mega X
  'charizard-mega-x': {
    id: 'charizard-mega-x',
    name: 'Mega Charizard X',
    baseSpeciesId: 6,
    requiredMegaStone: 'charizardite_x',
    types: ['fire', 'dragon'],
    baseStats: {
      hp: 78,
      atk: 130,
      def: 111,
      spAtk: 130,
      spDef: 85,
      spd: 100,
    },
    ability: 'Tough Claws',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10034.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10034.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10034.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10034.gif',
    },
  },

  // Charizard Mega Y
  'charizard-mega-y': {
    id: 'charizard-mega-y',
    name: 'Mega Charizard Y',
    baseSpeciesId: 6,
    requiredMegaStone: 'charizardite_y',
    types: ['fire', 'flying'],
    baseStats: {
      hp: 78,
      atk: 104,
      def: 78,
      spAtk: 159,
      spDef: 115,
      spd: 100,
    },
    ability: 'Drought',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10035.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10035.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10035.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10035.gif',
    },
  },

  // Blastoise Mega
  'blastoise-mega': {
    id: 'blastoise-mega',
    name: 'Mega Blastoise',
    baseSpeciesId: 9,
    requiredMegaStone: 'blastoisinite',
    types: ['water'],
    baseStats: {
      hp: 79,
      atk: 103,
      def: 120,
      spAtk: 135,
      spDef: 115,
      spd: 78,
    },
    ability: 'Mega Launcher',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10036.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10036.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10036.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10036.gif',
    },
  },

  // Alakazam Mega
  'alakazam-mega': {
    id: 'alakazam-mega',
    name: 'Mega Alakazam',
    baseSpeciesId: 65,
    requiredMegaStone: 'alakazite',
    types: ['psychic'],
    baseStats: {
      hp: 55,
      atk: 50,
      def: 65,
      spAtk: 175,
      spDef: 105,
      spd: 150,
    },
    ability: 'Trace',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10037.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10037.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10037.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10037.gif',
    },
  },

  // Gengar Mega
  'gengar-mega': {
    id: 'gengar-mega',
    name: 'Mega Gengar',
    baseSpeciesId: 94,
    requiredMegaStone: 'gengarite',
    types: ['ghost', 'poison'],
    baseStats: {
      hp: 60,
      atk: 65,
      def: 80,
      spAtk: 170,
      spDef: 95,
      spd: 130,
    },
    ability: 'Shadow Tag',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10038.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10038.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10038.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10038.gif',
    },
  },

  // Gyarados Mega
  'gyarados-mega': {
    id: 'gyarados-mega',
    name: 'Mega Gyarados',
    baseSpeciesId: 130,
    requiredMegaStone: 'gyaradosite',
    types: ['water', 'dark'],
    baseStats: {
      hp: 95,
      atk: 155,
      def: 109,
      spAtk: 70,
      spDef: 130,
      spd: 81,
    },
    ability: 'Mold Breaker',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10041.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10041.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10041.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10041.gif',
    },
  },

  // Mewtwo Mega X
  'mewtwo-mega-x': {
    id: 'mewtwo-mega-x',
    name: 'Mega Mewtwo X',
    baseSpeciesId: 150,
    requiredMegaStone: 'mewtwonite_x',
    types: ['psychic', 'fighting'],
    baseStats: {
      hp: 106,
      atk: 190,
      def: 100,
      spAtk: 154,
      spDef: 100,
      spd: 130,
    },
    ability: 'Steadfast',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10043.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10043.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10043.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10043.gif',
    },
  },

  // Mewtwo Mega Y
  'mewtwo-mega-y': {
    id: 'mewtwo-mega-y',
    name: 'Mega Mewtwo Y',
    baseSpeciesId: 150,
    requiredMegaStone: 'mewtwonite_y',
    types: ['psychic'],
    baseStats: {
      hp: 106,
      atk: 150,
      def: 70,
      spAtk: 194,
      spDef: 120,
      spd: 140,
    },
    ability: 'Insomnia',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10044.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10044.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10044.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10044.gif',
    },
  },

  // Blaziken Mega
  'blaziken-mega': {
    id: 'blaziken-mega',
    name: 'Mega Blaziken',
    baseSpeciesId: 257,
    requiredMegaStone: 'blazikenite',
    types: ['fire', 'fighting'],
    baseStats: {
      hp: 80,
      atk: 160,
      def: 80,
      spAtk: 130,
      spDef: 80,
      spd: 100,
    },
    ability: 'Speed Boost',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10050.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10050.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10050.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10050.gif',
    },
  },

  // Gardevoir Mega
  'gardevoir-mega': {
    id: 'gardevoir-mega',
    name: 'Mega Gardevoir',
    baseSpeciesId: 282,
    requiredMegaStone: 'gardevoirite',
    types: ['psychic', 'fairy'],
    baseStats: {
      hp: 68,
      atk: 85,
      def: 65,
      spAtk: 165,
      spDef: 135,
      spd: 100,
    },
    ability: 'Pixilate',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10051.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10051.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10051.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10051.gif',
    },
  },

  // Tyranitar Mega
  'tyranitar-mega': {
    id: 'tyranitar-mega',
    name: 'Mega Tyranitar',
    baseSpeciesId: 248,
    requiredMegaStone: 'tyranitarite',
    types: ['rock', 'dark'],
    baseStats: {
      hp: 100,
      atk: 164,
      def: 150,
      spAtk: 95,
      spDef: 120,
      spd: 71,
    },
    ability: 'Sand Stream',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10049.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10049.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10049.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10049.gif',
    },
  },

  // Salamence Mega
  'salamence-mega': {
    id: 'salamence-mega',
    name: 'Mega Salamence',
    baseSpeciesId: 373,
    requiredMegaStone: 'salamencite',
    types: ['dragon', 'flying'],
    baseStats: {
      hp: 95,
      atk: 145,
      def: 130,
      spAtk: 120,
      spDef: 90,
      spd: 120,
    },
    ability: 'Aerilate',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10089.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10089.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10089.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10089.gif',
    },
  },

  // Lucario Mega
  'lucario-mega': {
    id: 'lucario-mega',
    name: 'Mega Lucario',
    baseSpeciesId: 448,
    requiredMegaStone: 'lucarionite',
    types: ['fighting', 'steel'],
    baseStats: {
      hp: 70,
      atk: 145,
      def: 88,
      spAtk: 140,
      spDef: 70,
      spd: 112,
    },
    ability: 'Adaptability',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10059.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10059.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10059.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10059.gif',
    },
  },

  // Garchomp Mega
  'garchomp-mega': {
    id: 'garchomp-mega',
    name: 'Mega Garchomp',
    baseSpeciesId: 445,
    requiredMegaStone: 'garchompite',
    types: ['dragon', 'ground'],
    baseStats: {
      hp: 108,
      atk: 170,
      def: 115,
      spAtk: 120,
      spDef: 95,
      spd: 92,
    },
    ability: 'Sand Force',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10058.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10058.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10058.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10058.gif',
    },
  },

  // Rayquaza Mega
  'rayquaza-mega': {
    id: 'rayquaza-mega',
    name: 'Mega Rayquaza',
    baseSpeciesId: 384,
    requiredMegaStone: 'meteorite',
    types: ['dragon', 'flying'],
    baseStats: {
      hp: 105,
      atk: 180,
      def: 100,
      spAtk: 180,
      spDef: 100,
      spd: 115,
    },
    ability: 'Delta Stream',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10079.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10079.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10079.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10079.gif',
    },
  },
  // Sableye Mega
  'sableye-mega': {
    id: 'sableye-mega',
    name: 'Mega Sableye',
    baseSpeciesId: 302,
    requiredMegaStone: 'sablenite',
    types: ['dark', 'ghost'],
    baseStats: {
      hp: 50,
      atk: 85,
      def: 125,
      spAtk: 85,
      spDef: 115,
      spd: 20,
    },
    ability: 'Magic Bounce',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10066.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10066.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10066.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10066.gif',
    },
  },
  // Beedrill Mega
  'beedrill-mega': {
    id: 'beedrill-mega',
    name: 'Mega Beedrill',
    baseSpeciesId: 15,
    requiredMegaStone: 'beedrillite',
    types: ['bug', 'poison'],
    baseStats: { hp: 65, atk: 150, def: 40, spAtk: 15, spDef: 80, spd: 145 },
    ability: 'Adaptability',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10090.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10090.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10090.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10090.gif',
    },
  },
  // Pidgeot Mega
  'pidgeot-mega': {
    id: 'pidgeot-mega',
    name: 'Mega Pidgeot',
    baseSpeciesId: 18,
    requiredMegaStone: 'pidgeotite',
    types: ['normal', 'flying'],
    baseStats: { hp: 83, atk: 80, def: 80, spAtk: 135, spDef: 80, spd: 121 },
    ability: 'No Guard',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10073.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10073.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10073.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10073.gif',
    },
  },
  // Slowbro Mega
  'slowbro-mega': {
    id: 'slowbro-mega',
    name: 'Mega Slowbro',
    baseSpeciesId: 80,
    requiredMegaStone: 'slowbronite',
    types: ['water', 'psychic'],
    baseStats: { hp: 95, atk: 75, def: 180, spAtk: 130, spDef: 80, spd: 30 },
    ability: 'Shell Armor',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10071.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10071.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10071.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10071.gif',
    },
  },
  // Kangaskhan Mega
  'kangaskhan-mega': {
    id: 'kangaskhan-mega',
    name: 'Mega Kangaskhan',
    baseSpeciesId: 115,
    requiredMegaStone: 'kangaskhanite',
    types: ['normal'],
    baseStats: { hp: 105, atk: 125, def: 100, spAtk: 60, spDef: 100, spd: 100 },
    ability: 'Parental Bond',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10039.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10039.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10039.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10039.gif',
    },
  },
  // Pinsir Mega
  'pinsir-mega': {
    id: 'pinsir-mega',
    name: 'Mega Pinsir',
    baseSpeciesId: 127,
    requiredMegaStone: 'pinsirite',
    types: ['bug', 'flying'],
    baseStats: { hp: 65, atk: 155, def: 120, spAtk: 65, spDef: 90, spd: 105 },
    ability: 'Aerilate',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10040.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10040.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10040.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10040.gif',
    },
  },
  // Aerodactyl Mega
  'aerodactyl-mega': {
    id: 'aerodactyl-mega',
    name: 'Mega Aerodactyl',
    baseSpeciesId: 142,
    requiredMegaStone: 'aerodactylite',
    types: ['rock', 'flying'],
    baseStats: { hp: 80, atk: 135, def: 85, spAtk: 70, spDef: 95, spd: 150 },
    ability: 'Tough Claws',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10042.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10042.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10042.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10042.gif',
    },
  },
  // Ampharos Mega
  'ampharos-mega': {
    id: 'ampharos-mega',
    name: 'Mega Ampharos',
    baseSpeciesId: 181,
    requiredMegaStone: 'ampharosite',
    types: ['electric', 'dragon'],
    baseStats: { hp: 90, atk: 95, def: 105, spAtk: 165, spDef: 110, spd: 45 },
    ability: 'Mold Breaker',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10045.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10045.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10045.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10045.gif',
    },
  },
  // Steelix Mega
  'steelix-mega': {
    id: 'steelix-mega',
    name: 'Mega Steelix',
    baseSpeciesId: 208,
    requiredMegaStone: 'steelixite',
    types: ['steel', 'ground'],
    baseStats: { hp: 75, atk: 125, def: 230, spAtk: 55, spDef: 95, spd: 30 },
    ability: 'Sand Force',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10072.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10072.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10072.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10072.gif',
    },
  },
  // Scizor Mega
  'scizor-mega': {
    id: 'scizor-mega',
    name: 'Mega Scizor',
    baseSpeciesId: 212,
    requiredMegaStone: 'scizorite',
    types: ['bug', 'steel'],
    baseStats: { hp: 70, atk: 150, def: 140, spAtk: 65, spDef: 100, spd: 75 },
    ability: 'Technician',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10046.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10046.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10046.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10046.gif',
    },
  },
  // Heracross Mega
  'heracross-mega': {
    id: 'heracross-mega',
    name: 'Mega Heracross',
    baseSpeciesId: 214,
    requiredMegaStone: 'heracronite',
    types: ['bug', 'fighting'],
    baseStats: { hp: 80, atk: 185, def: 115, spAtk: 40, spDef: 105, spd: 75 },
    ability: 'Skill Link',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10047.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10047.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10047.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10047.gif',
    },
  },
  // Houndoom Mega
  'houndoom-mega': {
    id: 'houndoom-mega',
    name: 'Mega Houndoom',
    baseSpeciesId: 229,
    requiredMegaStone: 'houndoominite',
    types: ['dark', 'fire'],
    baseStats: { hp: 75, atk: 90, def: 90, spAtk: 140, spDef: 90, spd: 115 },
    ability: 'Solar Power',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10048.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10048.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10048.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10048.gif',
    },
  },
  // Sceptile Mega
  'sceptile-mega': {
    id: 'sceptile-mega',
    name: 'Mega Sceptile',
    baseSpeciesId: 254,
    requiredMegaStone: 'sceptilite',
    types: ['grass', 'dragon'],
    baseStats: { hp: 70, atk: 110, def: 75, spAtk: 145, spDef: 85, spd: 145 },
    ability: 'Lightning Rod',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10065.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10065.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10065.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10065.gif',
    },
  },
  // Swampert Mega
  'swampert-mega': {
    id: 'swampert-mega',
    name: 'Mega Swampert',
    baseSpeciesId: 260,
    requiredMegaStone: 'swampertite',
    types: ['water', 'ground'],
    baseStats: { hp: 100, atk: 150, def: 110, spAtk: 95, spDef: 110, spd: 70 },
    ability: 'Swift Swim',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10064.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10064.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10064.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10064.gif',
    },
  },
  // Mawile Mega
  'mawile-mega': {
    id: 'mawile-mega',
    name: 'Mega Mawile',
    baseSpeciesId: 303,
    requiredMegaStone: 'mawilite',
    types: ['steel', 'fairy'],
    baseStats: { hp: 50, atk: 105, def: 125, spAtk: 55, spDef: 95, spd: 50 },
    ability: 'Huge Power',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10052.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10052.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10052.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10052.gif',
    },
  },
  // Aggron Mega
  'aggron-mega': {
    id: 'aggron-mega',
    name: 'Mega Aggron',
    baseSpeciesId: 306,
    requiredMegaStone: 'aggronite',
    types: ['steel'],
    baseStats: { hp: 70, atk: 140, def: 230, spAtk: 60, spDef: 80, spd: 50 },
    ability: 'Filter',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10053.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10053.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10053.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10053.gif',
    },
  },
  // Medicham Mega
  'medicham-mega': {
    id: 'medicham-mega',
    name: 'Mega Medicham',
    baseSpeciesId: 308,
    requiredMegaStone: 'medichamite',
    types: ['fighting', 'psychic'],
    baseStats: { hp: 60, atk: 100, def: 85, spAtk: 80, spDef: 85, spd: 100 },
    ability: 'Pure Power',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10054.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10054.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10054.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10054.gif',
    },
  },
  // Manectric Mega
  'manectric-mega': {
    id: 'manectric-mega',
    name: 'Mega Manectric',
    baseSpeciesId: 310,
    requiredMegaStone: 'manectite',
    types: ['electric'],
    baseStats: { hp: 70, atk: 75, def: 80, spAtk: 135, spDef: 80, spd: 135 },
    ability: 'Intimidate',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10055.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10055.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10055.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10055.gif',
    },
  },
  // Sharpedo Mega
  'sharpedo-mega': {
    id: 'sharpedo-mega',
    name: 'Mega Sharpedo',
    baseSpeciesId: 319,
    requiredMegaStone: 'sharpedonite',
    types: ['water', 'dark'],
    baseStats: { hp: 70, atk: 140, def: 70, spAtk: 110, spDef: 65, spd: 105 },
    ability: 'Strong Jaw',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10070.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10070.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10070.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10070.gif',
    },
  },
  // Camerupt Mega
  'camerupt-mega': {
    id: 'camerupt-mega',
    name: 'Mega Camerupt',
    baseSpeciesId: 323,
    requiredMegaStone: 'cameruptite',
    types: ['fire', 'ground'],
    baseStats: { hp: 70, atk: 120, def: 100, spAtk: 145, spDef: 105, spd: 20 },
    ability: 'Sheer Force',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10087.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10087.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10087.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10087.gif',
    },
  },
  // Altaria Mega
  'altaria-mega': {
    id: 'altaria-mega',
    name: 'Mega Altaria',
    baseSpeciesId: 334,
    requiredMegaStone: 'altarianite',
    types: ['dragon', 'fairy'],
    baseStats: { hp: 75, atk: 110, def: 110, spAtk: 110, spDef: 105, spd: 80 },
    ability: 'Pixilate',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10067.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10067.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10067.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10067.gif',
    },
  },
  // Banette Mega
  'banette-mega': {
    id: 'banette-mega',
    name: 'Mega Banette',
    baseSpeciesId: 354,
    requiredMegaStone: 'banettite',
    types: ['ghost'],
    baseStats: { hp: 64, atk: 165, def: 75, spAtk: 93, spDef: 83, spd: 75 },
    ability: 'Prankster',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10056.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10056.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10056.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10056.gif',
    },
  },
  // Absol Mega
  'absol-mega': {
    id: 'absol-mega',
    name: 'Mega Absol',
    baseSpeciesId: 359,
    requiredMegaStone: 'absolite',
    types: ['dark'],
    baseStats: { hp: 65, atk: 150, def: 60, spAtk: 115, spDef: 60, spd: 115 },
    ability: 'Magic Bounce',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10057.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10057.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10057.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10057.gif',
    },
  },
  // Glalie Mega
  'glalie-mega': {
    id: 'glalie-mega',
    name: 'Mega Glalie',
    baseSpeciesId: 362,
    requiredMegaStone: 'glalitite',
    types: ['ice'],
    baseStats: { hp: 80, atk: 120, def: 80, spAtk: 120, spDef: 80, spd: 100 },
    ability: 'Refrigerate',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10074.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10074.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10074.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10074.gif',
    },
  },
  // Metagross Mega
  'metagross-mega': {
    id: 'metagross-mega',
    name: 'Mega Metagross',
    baseSpeciesId: 376,
    requiredMegaStone: 'metagrossite',
    types: ['steel', 'psychic'],
    baseStats: { hp: 80, atk: 145, def: 150, spAtk: 105, spDef: 110, spd: 110 },
    ability: 'Tough Claws',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10076.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10076.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10076.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10076.gif',
    },
  },
  // Latias Mega
  'latias-mega': {
    id: 'latias-mega',
    name: 'Mega Latias',
    baseSpeciesId: 380,
    requiredMegaStone: 'latiasite',
    types: ['dragon', 'psychic'],
    baseStats: { hp: 80, atk: 100, def: 120, spAtk: 140, spDef: 150, spd: 110 },
    ability: 'Levitate',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10062.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10062.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10062.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10062.gif',
    },
  },
  // Latios Mega
  'latios-mega': {
    id: 'latios-mega',
    name: 'Mega Latios',
    baseSpeciesId: 381,
    requiredMegaStone: 'latiosite',
    types: ['dragon', 'psychic'],
    baseStats: { hp: 80, atk: 130, def: 100, spAtk: 160, spDef: 120, spd: 110 },
    ability: 'Levitate',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10063.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10063.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10063.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10063.gif',
    },
  },
  // Lopunny Mega
  'lopunny-mega': {
    id: 'lopunny-mega',
    name: 'Mega Lopunny',
    baseSpeciesId: 428,
    requiredMegaStone: 'lopunnite',
    types: ['normal', 'fighting'],
    baseStats: { hp: 65, atk: 136, def: 94, spAtk: 54, spDef: 96, spd: 135 },
    ability: 'Scrappy',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10088.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10088.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10088.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10088.gif',
    },
  },
  // Abomasnow Mega
  'abomasnow-mega': {
    id: 'abomasnow-mega',
    name: 'Mega Abomasnow',
    baseSpeciesId: 460,
    requiredMegaStone: 'abomasite',
    types: ['grass', 'ice'],
    baseStats: { hp: 90, atk: 132, def: 105, spAtk: 132, spDef: 105, spd: 30 },
    ability: 'Snow Warning',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10060.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10060.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10060.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10060.gif',
    },
  },
  // Gallade Mega
  'gallade-mega': {
    id: 'gallade-mega',
    name: 'Mega Gallade',
    baseSpeciesId: 475,
    requiredMegaStone: 'galladite',
    types: ['psychic', 'fighting'],
    baseStats: { hp: 68, atk: 165, def: 95, spAtk: 65, spDef: 115, spd: 110 },
    ability: 'Inner Focus',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10068.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10068.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10068.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10068.gif',
    },
  },
  // Audino Mega
  'audino-mega': {
    id: 'audino-mega',
    name: 'Mega Audino',
    baseSpeciesId: 531,
    requiredMegaStone: 'audinite',
    types: ['normal', 'fairy'],
    baseStats: { hp: 103, atk: 60, def: 126, spAtk: 80, spDef: 126, spd: 50 },
    ability: 'Healer',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10069.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10069.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10069.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10069.gif',
    },
  },
  // Diancie Mega
  'diancie-mega': {
    id: 'diancie-mega',
    name: 'Mega Diancie',
    baseSpeciesId: 719,
    requiredMegaStone: 'diancite',
    types: ['rock', 'fairy'],
    baseStats: { hp: 50, atk: 160, def: 110, spAtk: 160, spDef: 110, spd: 110 },
    ability: 'Magic Bounce',
    sprites: {
      front: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10075.gif',
      back: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10075.gif',
      animatedFront: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/10075.gif',
      animatedBack: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/back/10075.gif',
    },
  },
};

/**
 * Checks if a Pokémon can Mega Evolve given the player's inventory and held item
 */
export function getAvailableMegaEvolution(
  pokedexId: number,
  heldItem?: string,
  inventory?: Record<string, number>
): MegaEvolutionConfig | null {
  // Player must possess the Key Stone (or have it in inventory)
  const hasKeyStone = !inventory || (inventory['key_stone'] || 0) > 0;
  if (!hasKeyStone) return null;

  for (const mega of Object.values(MEGA_EVOLUTIONS)) {
    if (mega.baseSpeciesId === pokedexId) {
      if (heldItem && heldItem === mega.requiredMegaStone) {
        return mega;
      }
    }
  }
  return null;
}
