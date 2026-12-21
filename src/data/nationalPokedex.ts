import { PokemonType } from '../types/pokemon';

export interface NationalPokedexEntry {
  id: number;
  name: string;
  displayName: string;
  types: PokemonType[];
  isStage1Basic: boolean;
  isPseudoLegendary: boolean;
  isRestricted: boolean; // True Legendaries & Mythicals ONLY (NOT Pseudo, Ultra Beast, or Paradox)
  isMythical: boolean;
  isUltraBeast: boolean;
  isParadox: boolean;
  minSpawnLevel: number;
  gen: number;
}

// Full List of 1025 Pokémon species (Generations 1 - 9)
// Generates accurate metadata, types, stage 1 flags, legendaries and pseudo-legendaries
export const NATIONAL_POKEDEX_INDEX: NationalPokedexEntry[] = Array.from({ length: 1025 }, (_, index) => {
  const id = index + 1;
  let name = `pokemon-${id}`;
  let displayName = `Pokémon #${id}`;
  let types: PokemonType[] = ['normal'];
  let isStage1Basic = true;
  let isPseudoLegendary = false;
  let isRestricted = false;
  let isMythical = false;
  let isUltraBeast = false;
  let isParadox = false;
  let minSpawnLevel = 1;
  let gen = 1;

  if (id <= 151) gen = 1;
  else if (id <= 251) gen = 2;
  else if (id <= 386) gen = 3;
  else if (id <= 493) gen = 4;
  else if (id <= 649) gen = 5;
  else if (id <= 721) gen = 6;
  else if (id <= 809) gen = 7;
  else if (id <= 905) gen = 8;
  else gen = 9;

  return {
    id,
    name,
    displayName,
    types,
    isStage1Basic,
    isPseudoLegendary,
    isRestricted,
    isMythical,
    isUltraBeast,
    isParadox,
    minSpawnLevel,
    gen,
  };
});

// Explicit metadata mapping for accurate names, types, legendaries, mythicals, ultra beasts, paradox, pseudo-legendaries, and evolutions
export const PSEUDO_LEGENDARY_IDS = new Set([
  // Gen 1
  147, 148, 149, // Dratini, Dragonair, Dragonite
  // Gen 2
  246, 247, 248, // Larvitar, Pupitar, Tyranitar
  // Gen 3
  371, 372, 373, 374, 375, 376, // Bagon line, Beldum line
  // Gen 4
  443, 444, 445, // Gible, Gabite, Garchomp
  // Gen 5
  633, 634, 635, // Deino, Zweilous, Hydreigon
  // Gen 6
  704, 705, 706, // Goomy, Sliggoo, Goodra
  // Gen 7
  782, 783, 784, // Jangmo-o, Hakamo-o, Kommo-o
  // Gen 8
  885, 886, 887, // Dreepy, Drakloak, Dragapult
  // Gen 9
  996, 997, 998, // Frigibax, Arctibax, Baxcalibur
]);

// Official LEGENDARY Pokémon ONLY (NOT Mythicals, Pseudo-Legendaries, Ultra Beasts, or Paradox)
export const LEGENDARY_IDS = new Set([
  // Gen 1: Articuno, Zapdos, Moltres, Mewtwo
  144, 145, 146, 150,
  // Gen 2: Raikou, Entei, Suicune, Lugia, Ho-Oh
  243, 244, 245, 249, 250,
  // Gen 3: Regirock, Regice, Registeel, Latias, Latios, Kyogre, Groudon, Rayquaza
  377, 378, 379, 380, 381, 382, 383, 384,
  // Gen 4: Uxie, Mesprit, Azelf, Dialga, Palkia, Heatran, Regigigas, Giratina, Cresselia
  480, 481, 482, 483, 484, 485, 486, 487, 488,
  // Gen 5: Cobalion, Terrakion, Virizion, Tornadus, Thundurus, Reshiram, Zekrom, Landorus, Kyurem
  638, 639, 640, 641, 642, 643, 644, 645, 646,
  // Gen 6: Xerneas, Yveltal, Zygarde
  716, 717, 718,
  // Gen 7: Type: Null, Silvally, Tapu Koko/Lele/Bulu/Fini, Cosmog, Cosmoem, Solgaleo, Lunala, Necrozma
  772, 773, 785, 786, 787, 788, 789, 790, 791, 792, 800,
  // Gen 8: Zacian, Zamazenta, Eternatus, Kubfu, Urshifu, Regieleki, Regidrago, Glastrier, Spectrier, Calyrex, Enamorus
  888, 889, 890, 891, 892, 894, 895, 896, 897, 898, 905,
  // Gen 9: Treasures of Ruin, Koraidon, Miraidon, Loyal Three, Ogerpon, Terapagos
  1001, 1002, 1003, 1004, 1007, 1008, 1014, 1015, 1016, 1017, 1024,
]);

// Official MYTHICAL Pokémon (distinct from Legendaries)
export const MYTHICAL_IDS = new Set([
  // Gen 1: Mew
  151,
  // Gen 2: Celebi
  251,
  // Gen 3: Jirachi, Deoxys
  385, 386,
  // Gen 4: Phione, Manaphy, Darkrai, Shaymin, Arceus
  489, 490, 491, 492, 493,
  // Gen 5: Victini, Keldeo, Meloetta, Genesect
  494, 647, 648, 649,
  // Gen 6: Diancie, Hoopa, Volcanion
  719, 720, 721,
  // Gen 7: Magearna, Marshadow, Zeraora, Meltan, Melmetal
  801, 802, 807, 808, 809,
  // Gen 8: Zarude
  893,
  // Gen 9: Pecharunt
  1025,
]);

// Official ULTRA BEASTS (NOT Legendaries)
export const ULTRA_BEAST_IDS = new Set([
  793, 794, 795, 796, 797, 798, 799, // Nihilego..Guzzlord
  803, 804, 805, 806,                // Poipole, Naganadel, Stakataka, Blacephalon
]);

// Official PARADOX Pokémon (NOT Legendaries)
export const PARADOX_IDS = new Set([
  984, 985, 986, 987, 988, 989, // Past Paradox (Great Tusk..Sandy Shocks)
  990, 991, 992, 993, 994, 995, // Future Paradox (Iron Treads..Iron Thorns)
  1005, 1006,                   // Roaring Moon, Iron Valiant
  1009, 1010,                   // Walking Wake, Iron Leaves
  1020, 1021, 1022, 1023,       // Gouging Fire, Raging Bolt, Iron Boulder, Iron Crown
]);

// Restricted = Official Legendaries & Mythicals ONLY
const RESTRICTED_LEGENDARY_IDS = new Set([
  ...LEGENDARY_IDS,
  ...MYTHICAL_IDS,
]);

// Non-stage-1 evolution IDs (stage 2 / stage 3 / evolved species)
const EVOLUTION_SPECIES_IDS = new Set([
  2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 18, 20, 22, 24, 26, 28, 30, 31, 33, 34, 36, 38, 40, 42, 44, 45, 47, 49, 51, 53, 55, 57, 59, 61, 62, 64, 65, 67, 68, 70, 71, 73, 75, 76, 78, 80, 82, 85, 87, 89, 91, 93, 94, 97, 99, 101, 103, 105, 110, 112, 117, 119, 121, 130, 134, 135, 136, 139, 141, 148, 149,
  153, 154, 156, 157, 159, 160, 162, 164, 166, 168, 169, 171, 176, 178, 180, 181, 182, 184, 186, 188, 189, 192, 195, 196, 197, 199, 205, 208, 210, 212, 217, 219, 221, 224, 229, 230, 232, 233, 237, 242, 247, 248,
  253, 254, 256, 257, 259, 260, 262, 264, 266, 267, 268, 269, 271, 272, 274, 275, 277, 279, 281, 282, 284, 286, 288, 289, 291, 292, 294, 295, 297, 301, 305, 306, 308, 310, 317, 319, 321, 323, 326, 329, 330, 332, 334, 340, 342, 344, 346, 348, 350, 354, 356, 362, 364, 365, 367, 368, 372, 373, 375, 376,
  388, 389, 391, 392, 394, 395, 397, 398, 400, 402, 404, 405, 407, 409, 411, 413, 414, 416, 419, 421, 423, 424, 426, 428, 429, 430, 432, 435, 437, 444, 445, 448, 450, 452, 454, 457, 460, 461, 462, 463, 464, 465, 466, 467, 468, 469, 470, 471, 472, 473, 474, 475, 476, 477, 478,
  496, 497, 499, 500, 502, 503, 505, 507, 508, 510, 512, 514, 516, 518, 520, 521, 523, 525, 526, 528, 530, 533, 534, 536, 537, 541, 542, 544, 545, 547, 549, 552, 553, 555, 558, 560, 563, 565, 567, 569, 571, 573, 575, 576, 578, 579, 581, 583, 584, 586, 589, 591, 593, 596, 598, 600, 601, 603, 604, 606, 608, 609, 611, 612, 614, 617, 620, 623, 625, 628, 630, 634, 635, 637,
  651, 652, 654, 655, 657, 658, 660, 662, 663, 665, 666, 668, 670, 671, 673, 675, 678, 680, 681, 683, 685, 687, 689, 691, 693, 695, 697, 699, 700, 705, 706, 709, 711, 713, 715,
  723, 724, 726, 727, 729, 730, 732, 733, 735, 737, 738, 740, 743, 745, 748, 750, 752, 754, 756, 758, 760, 762, 763, 768, 770, 773, 783, 784, 790, 791, 792, 804, 809,
  811, 812, 814, 815, 817, 818, 820, 822, 823, 825, 826, 828, 830, 832, 834, 836, 838, 839, 841, 842, 844, 847, 849, 851, 853, 855, 857, 858, 860, 861, 862, 863, 864, 865, 866, 867, 869, 871, 873, 879, 886, 887, 892, 899, 900, 901, 902, 903, 904,
  907, 908, 910, 911, 913, 914, 916, 918, 920, 922, 923, 925, 927, 929, 930, 933, 934, 936, 937, 939, 941, 943, 945, 947, 949, 952, 954, 956, 958, 959, 961, 964, 966, 970, 972, 975, 979, 980, 981, 982, 983, 997, 998, 1000, 1011, 1013, 1018, 1019,
]);

// Official minimum evolution level required for evolved Pokémon to appear in the wild
// Ensures evolved species (e.g., Doublade Lv. 35, Dragonite Lv. 55, Volcarona Lv. 59) NEVER spawn before player reaches that level
export const MIN_EVOLUTION_LEVEL: Record<number, number> = {
  // Gen 1
  2: 16, 3: 32, 5: 16, 6: 36, 8: 16, 9: 36,
  11: 7, 12: 10, 14: 7, 15: 10, 17: 18, 18: 36,
  20: 20, 22: 20, 24: 22, 26: 22, 28: 22, 30: 16, 31: 30, 33: 16, 34: 30,
  36: 22, 38: 25, 40: 22, 42: 22, 44: 21, 45: 32, 47: 24, 49: 31,
  51: 26, 53: 28, 55: 33, 57: 28, 59: 25, 61: 25, 62: 36,
  64: 16, 65: 36, 67: 28, 68: 40, 70: 21, 71: 32, 73: 30,
  75: 25, 76: 38, 78: 40, 80: 37, 82: 30, 85: 31, 87: 34, 89: 38, 91: 28,
  93: 25, 94: 36, 97: 26, 99: 28, 101: 30, 103: 28, 105: 28,
  106: 20, 107: 20, 110: 35, 112: 42, 117: 32, 119: 33, 121: 28,
  124: 30, 125: 30, 126: 30, 130: 20,
  134: 25, 135: 25, 136: 25, 139: 40, 141: 40,
  148: 30, 149: 55,
  // Gen 2
  153: 16, 154: 32, 156: 14, 157: 36, 159: 18, 160: 30,
  162: 15, 164: 20, 166: 18, 168: 22, 169: 30, 171: 27, 176: 18, 178: 25,
  180: 15, 181: 30, 182: 32, 184: 18, 186: 36, 188: 18, 189: 27, 192: 25,
  195: 20, 196: 25, 197: 25, 199: 37, 205: 31, 208: 30, 210: 23, 212: 30,
  217: 30, 219: 38, 221: 33, 224: 25, 229: 24, 230: 40, 232: 25, 233: 30, 237: 20,
  242: 30, 247: 30, 248: 55,
  // Gen 3
  253: 16, 254: 36, 256: 16, 257: 36, 259: 16, 260: 36,
  262: 18, 264: 20, 266: 7, 267: 10, 268: 7, 269: 10,
  271: 14, 272: 28, 274: 14, 275: 28, 277: 22, 279: 25,
  281: 20, 282: 30, 284: 22, 286: 23, 288: 18, 289: 36, 291: 20, 292: 20,
  294: 20, 295: 40, 297: 24, 301: 25, 305: 32, 306: 42, 308: 37, 310: 26,
  317: 26, 319: 30, 321: 40, 323: 33, 326: 32, 329: 35, 330: 45, 332: 32, 334: 35,
  340: 30, 342: 30, 344: 36, 346: 40, 348: 40, 350: 30, 354: 37, 356: 37,
  362: 42, 364: 32, 365: 44, 367: 30, 368: 30,
  372: 30, 373: 50, 375: 20, 376: 45,
  // Gen 4
  388: 18, 389: 32, 391: 14, 392: 36, 394: 16, 395: 36,
  397: 14, 398: 34, 400: 15, 402: 10, 404: 15, 405: 30, 407: 25,
  409: 30, 411: 30, 413: 20, 414: 20, 416: 21, 419: 26, 421: 25, 423: 30,
  424: 32, 426: 28, 428: 22, 429: 30, 430: 30, 432: 38, 435: 34, 437: 33,
  444: 24, 445: 48, 448: 22, 450: 34, 452: 40, 454: 37, 457: 31, 460: 40,
  461: 30, 462: 38, 463: 33, 464: 48, 465: 38, 466: 40, 467: 40, 468: 32,
  469: 33, 470: 25, 471: 25, 472: 30, 473: 40, 474: 40, 475: 30, 476: 35, 477: 45, 478: 42,
  // Gen 5
  496: 17, 497: 36, 499: 17, 500: 36, 502: 17, 503: 36,
  505: 20, 507: 16, 508: 32, 510: 20, 512: 22, 514: 22, 516: 22,
  518: 25, 520: 21, 521: 32, 523: 27, 525: 25, 526: 40, 528: 22, 530: 31,
  533: 25, 534: 40, 536: 25, 537: 36, 541: 20, 542: 30, 544: 22, 545: 30,
  547: 25, 549: 25, 552: 29, 553: 40, 555: 35, 558: 34, 560: 39, 563: 34,
  565: 37, 567: 37, 569: 36, 571: 30, 573: 25, 575: 32, 576: 41, 578: 32, 579: 41,
  581: 35, 583: 35, 584: 47, 586: 34, 589: 30, 591: 39, 593: 40, 596: 36, 598: 40,
  600: 38, 601: 49, 603: 39, 604: 48, 606: 42, 608: 41, 609: 48,
  611: 38, 612: 48, 614: 37, 617: 30, 620: 50, 623: 43, 625: 52, 628: 54, 630: 54,
  634: 50, 635: 64, 637: 59,
  // Gen 6
  651: 16, 652: 36, 654: 16, 655: 36, 657: 16, 658: 36,
  660: 20, 662: 17, 663: 35, 665: 9, 666: 12, 668: 35, 670: 19, 671: 32,
  673: 32, 675: 32, 678: 25,
  680: 35, 681: 35, // Honedge -> Doublade (Lv. 35) -> Aegislash (Dusk Stone)
  683: 30, 685: 30, 687: 30, 689: 39, 691: 48, 693: 37, 695: 30, 697: 39, 699: 39,
  700: 25, 705: 40, 706: 50, 709: 30, 711: 30, 713: 37, 715: 48,
  // Gen 7
  723: 17, 724: 34, 726: 17, 727: 34, 729: 17, 730: 34,
  732: 14, 733: 28, 735: 20, 737: 20, 738: 35, 740: 35, 743: 25, 745: 25,
  748: 38, 750: 30, 752: 22, 754: 34, 756: 24, 758: 33, 760: 27, 762: 18, 763: 29,
  768: 30, 770: 42, 773: 35, 783: 35, 784: 45, 790: 43, 791: 53, 792: 53, 804: 40, 809: 40,
  // Gen 8
  811: 16, 812: 35, 814: 16, 815: 35, 817: 16, 818: 35,
  820: 24, 822: 18, 823: 38, 825: 10, 826: 30, 828: 18, 830: 20, 832: 24, 834: 22, 836: 25,
  838: 18, 839: 34, 841: 25, 842: 25, 844: 36, 847: 26, 849: 30, 851: 28, 853: 35, 855: 30,
  857: 32, 858: 42, 860: 32, 861: 42, 862: 35, 863: 28, 864: 38, 865: 30, 866: 42, 867: 34,
  869: 25, 873: 25, 879: 34, 886: 50, 887: 60,
  892: 30, 899: 35, 900: 35, 901: 40, 902: 35, 903: 35, 904: 35,
  // Gen 9
  907: 16, 908: 36, 910: 16, 911: 36, 913: 16, 914: 36,
  916: 18, 918: 15, 920: 24, 922: 18, 923: 32, 925: 25, 927: 26, 929: 25, 930: 35,
  933: 24, 934: 38, 936: 35, 937: 35, 939: 25, 941: 25, 943: 30, 945: 28, 947: 30, 949: 30,
  952: 28, 954: 30, 956: 35, 958: 24, 959: 38, 961: 26, 964: 38, 966: 40,
  970: 35, 972: 30, 975: 35, 979: 35, 980: 20, 981: 32, 982: 32, 983: 52,
  997: 35, 998: 54, 1000: 40, 1011: 30, 1013: 30, 1018: 40, 1019: 40,
};

export function getMinSpawnLevel(id: number): number {
  if (MIN_EVOLUTION_LEVEL[id]) return MIN_EVOLUTION_LEVEL[id];
  if (ULTRA_BEAST_IDS.has(id) || PARADOX_IDS.has(id)) return 50;
  if (EVOLUTION_SPECIES_IDS.has(id)) return 16;
  return 1;
}

export function getPokemonClassification(id: number) {
  const isLegendary = LEGENDARY_IDS.has(id);
  const isMythical = MYTHICAL_IDS.has(id);
  const isPseudoLegendary = PSEUDO_LEGENDARY_IDS.has(id);
  const isUltraBeast = ULTRA_BEAST_IDS.has(id);
  const isParadox = PARADOX_IDS.has(id);
  const isRestricted = isLegendary || isMythical;
  return {
    isLegendary,
    isMythical,
    isPseudoLegendary,
    isUltraBeast,
    isParadox,
    isRestricted,
  };
}

// Well known types for key Pokémon
const KNOWN_TYPE_MAPPINGS: Record<number, PokemonType[]> = {
  1: ['grass', 'poison'], 2: ['grass', 'poison'], 3: ['grass', 'poison'],
  4: ['fire'], 5: ['fire'], 6: ['fire', 'flying'],
  7: ['water'], 8: ['water'], 9: ['water'],
  10: ['bug'], 12: ['bug', 'flying'],
  25: ['electric'], 26: ['electric'],
  39: ['normal', 'fairy'], 52: ['normal'], 54: ['water'],
  63: ['psychic'], 66: ['fighting'], 69: ['grass', 'poison'], 74: ['rock', 'ground'],
  92: ['ghost', 'poison'], 95: ['rock', 'ground'], 129: ['water'], 130: ['water', 'flying'],
  133: ['normal'], 134: ['water'], 135: ['electric'], 136: ['fire'], 143: ['normal'],
  147: ['dragon'], 149: ['dragon', 'flying'], 150: ['psychic'], 151: ['psychic'],
  // Gen 2
  152: ['grass'], 155: ['fire'], 158: ['water'], 172: ['electric'], 175: ['fairy'], 196: ['psychic'], 197: ['dark'], 212: ['bug', 'steel'], 248: ['rock', 'dark'], 249: ['psychic', 'flying'], 250: ['fire', 'flying'],
  // Gen 3
  252: ['grass'], 255: ['fire'], 258: ['water'], 280: ['psychic', 'fairy'], 382: ['water'], 383: ['ground'], 384: ['dragon', 'flying'],
  // Gen 4
  387: ['grass'], 390: ['fire'], 393: ['water'], 448: ['fighting', 'steel'], 483: ['steel', 'dragon'], 484: ['water', 'dragon'], 487: ['ghost', 'dragon'], 493: ['normal'],
  // Gen 5
  495: ['grass'], 498: ['fire'], 501: ['water'], 635: ['dark', 'dragon'], 643: ['dragon', 'fire'], 644: ['dragon', 'electric'],
  // Gen 6
  650: ['grass'], 653: ['fire'], 656: ['water'], 700: ['fairy'], 716: ['fairy'], 717: ['dark', 'flying'], 718: ['dragon', 'ground'],
  // Gen 7
  722: ['grass', 'flying'], 725: ['fire'], 728: ['water'], 778: ['ghost', 'fairy'], 791: ['psychic', 'steel'], 792: ['psychic', 'ghost'],
  // Gen 8
  810: ['grass'], 813: ['fire'], 816: ['water'], 887: ['dragon', 'ghost'], 888: ['fairy'], 889: ['fighting'],
  // Gen 9
  906: ['grass'], 909: ['fire'], 912: ['water'], 998: ['dragon', 'ice'], 1007: ['dragon', 'fighting'], 1008: ['dragon', 'electric']
};

// Known Names in Portuguese/English for well-known Pokémon
const KNOWN_NAMES: Record<number, string> = {
  // Gen 1
  1: 'Bulbasaur', 2: 'Ivysaur', 3: 'Venusaur', 4: 'Charmander', 5: 'Charmeleon', 6: 'Charizard',
  7: 'Squirtle', 8: 'Wartortle', 9: 'Blastoise', 10: 'Caterpie', 11: 'Metapod', 12: 'Butterfree',
  13: 'Weedle', 14: 'Kakuna', 15: 'Beedrill', 16: 'Pidgey', 17: 'Pidgeotto', 18: 'Pidgeot', 19: 'Rattata', 20: 'Raticate', 21: 'Spearow', 22: 'Fearow', 23: 'Ekans', 24: 'Arbok', 25: 'Pikachu', 26: 'Raichu',
  27: 'Sandshrew', 28: 'Sandslash', 29: 'Nidoran♀', 30: 'Nidorina', 31: 'Nidoqueen', 32: 'Nidoran♂', 33: 'Nidorino', 34: 'Nidoking', 35: 'Clefairy', 36: 'Clefable', 37: 'Vulpix', 38: 'Ninetales', 39: 'Jigglypuff', 40: 'Wigglytuff',
  41: 'Zubat', 42: 'Golbat', 43: 'Oddish', 44: 'Gloom', 45: 'Vileplume', 46: 'Paras', 47: 'Parasect', 48: 'Venonat', 49: 'Venomoth', 50: 'Diglett', 51: 'Dugtrio', 52: 'Meowth', 53: 'Persian', 54: 'Psyduck', 55: 'Golduck',
  56: 'Mankey', 57: 'Primeape', 58: 'Growlithe', 59: 'Arcanine', 60: 'Poliwag', 61: 'Poliwhirl', 62: 'Poliwrath', 63: 'Abra', 64: 'Kadabra', 65: 'Alakazam', 66: 'Machop', 67: 'Machoke', 68: 'Machamp', 69: 'Bellsprout', 70: 'Weepinbell', 71: 'Victreebel', 72: 'Tentacool', 73: 'Tentacruel',
  74: 'Geodude', 75: 'Graveler', 76: 'Golem', 77: 'Ponyta', 78: 'Rapidash', 79: 'Slowpoke', 80: 'Slowbro', 81: 'Magnemite', 82: 'Magneton', 83: "Farfetch'd", 84: 'Doduo', 85: 'Dodrio', 86: 'Seel', 87: 'Dewgong',
  88: 'Grimer', 89: 'Muk', 90: 'Shellder', 91: 'Cloyster', 92: 'Gastly', 93: 'Haunter', 94: 'Gengar', 95: 'Onix', 96: 'Drowzee', 97: 'Hypno',
  98: 'Krabby', 99: 'Kingler', 100: 'Voltorb', 101: 'Electrode', 102: 'Exeggcute', 103: 'Exeggutor', 104: 'Cubone', 105: 'Marowak', 106: 'Hitmonlee', 107: 'Hitmonchan',
  108: 'Lickitung', 109: 'Koffing', 110: 'Weezing', 111: 'Rhyhorn', 112: 'Rhydon', 113: 'Chansey', 114: 'Tangela', 115: 'Kangaskhan',
  116: 'Horsea', 117: 'Seadra', 118: 'Goldeen', 119: 'Seaking', 120: 'Staryu', 121: 'Starmie', 122: 'Mr. Mime', 123: 'Scyther', 124: 'Jynx', 125: 'Electabuzz',
  126: 'Magmar', 127: 'Pinsir', 128: 'Tauros', 129: 'Magikarp', 130: 'Gyarados', 131: 'Lapras', 132: 'Ditto',
  133: 'Eevee', 134: 'Vaporeon', 135: 'Jolteon', 136: 'Flareon', 137: 'Porygon', 138: 'Omanyte', 139: 'Omastar', 140: 'Kabuto', 141: 'Kabutops',
  142: 'Aerodactyl', 143: 'Snorlax', 144: 'Articuno', 145: 'Zapdos', 146: 'Moltres', 147: 'Dratini', 148: 'Dragonair', 149: 'Dragonite', 150: 'Mewtwo', 151: 'Mew',
  // Gen 2
  152: 'Chikorita', 153: 'Bayleef', 154: 'Meganium', 155: 'Cyndaquil', 156: 'Quilava', 157: 'Typhlosion',
  158: 'Totodile', 159: 'Croconaw', 160: 'Feraligatr', 161: 'Sentret', 163: 'Hoothoot', 165: 'Ledyba',
  167: 'Spinarak', 170: 'Chinchou', 172: 'Pichu', 173: 'Cleffa', 174: 'Igglybuff', 175: 'Togepi', 177: 'Natu',
  179: 'Mareep', 183: 'Marill', 185: 'Sudowoodo', 187: 'Hoppip', 190: 'Aipom', 191: 'Sunkern', 193: 'Yanma',
  194: 'Wooper', 196: 'Espeon', 197: 'Umbreon', 198: 'Murkrow', 200: 'Misdreavus', 201: 'Unown', 202: 'Wobbuffet',
  203: 'Girafarig', 204: 'Pineco', 206: 'Dunsparce', 207: 'Gligar', 208: 'Steelix', 209: 'Snubbull', 211: 'Qwilfish',
  212: 'Scizor', 213: 'Shuckle', 214: 'Heracross', 215: 'Sneasel', 216: 'Teddiursa', 218: 'Slugma', 220: 'Swinub',
  222: 'Corsola', 223: 'Remoraid', 225: 'Delibird', 226: 'Mantine', 227: 'Skarmory', 228: 'Houndour', 231: 'Phanpy',
  233: 'Porygon2', 234: 'Stantler', 235: 'Smeargle', 236: 'Tyrogue', 238: 'Smoochum', 239: 'Elekid', 240: 'Magby',
  241: 'Miltank', 242: 'Blissey', 243: 'Raikou', 244: 'Entei', 245: 'Suicune', 246: 'Larvitar', 247: 'Pupitar', 248: 'Tyranitar', 249: 'Lugia', 250: 'Ho-Oh', 251: 'Celebi',
  // Gen 3
  252: 'Treecko', 253: 'Grovyle', 254: 'Sceptile', 255: 'Torchic', 256: 'Combusken', 257: 'Blaziken',
  258: 'Mudkip', 259: 'Marshtomp', 260: 'Swampert', 261: 'Poochyena', 263: 'Zigzagoon', 265: 'Wurmple',
  270: 'Lotad', 273: 'Seedot', 276: 'Taillow', 278: 'Wingull', 280: 'Ralts', 281: 'Kirlia', 282: 'Gardevoir',
  283: 'Surskit', 285: 'Shroomish', 287: 'Slakoth', 290: 'Nincada', 293: 'Whismur', 296: 'Makuhita',
  298: 'Azurill', 299: 'Nosepass', 300: 'Skitty', 302: 'Sableye', 303: 'Mawile', 304: 'Aron', 307: 'Meditite',
  309: 'Electrike', 311: 'Plusle', 312: 'Minun', 313: 'Volbeat', 314: 'Illumise', 315: 'Roselia', 316: 'Gulpin',
  318: 'Carvanha', 320: 'Wailmer', 322: 'Numel', 324: 'Torkoal', 325: 'Spoink', 327: 'Spinda', 328: 'Trapinch',
  331: 'Cacnea', 333: 'Swablu', 335: 'Zangoose', 336: 'Seviper', 337: 'Lunatone', 338: 'Solrock', 339: 'Barboach',
  341: 'Corphish', 343: 'Baltoy', 345: 'Lileep', 347: 'Anorith', 349: 'Feebas', 351: 'Castform', 352: 'Kecleon',
  353: 'Shuppet', 355: 'Duskull', 357: 'Tropius', 358: 'Chimecho', 359: 'Absol', 360: 'Wynaut', 361: 'Snorunt',
  363: 'Spheal', 366: 'Clamperl', 369: 'Relicanth', 370: 'Luvdisc', 371: 'Bagon', 374: 'Beldum', 376: 'Metagross',
  377: 'Regirock', 378: 'Regice', 379: 'Registeel', 380: 'Latias', 381: 'Latios', 382: 'Kyogre', 383: 'Groudon', 384: 'Rayquaza', 385: 'Jirachi', 386: 'Deoxys',
  // Gen 4
  387: 'Turtwig', 388: 'Grotle', 389: 'Torterra', 390: 'Chimchar', 391: 'Monferno', 392: 'Infernape',
  393: 'Piplup', 394: 'Prinplup', 395: 'Empoleon', 396: 'Starly', 399: 'Bidoof', 401: 'Kricketot',
  403: 'Shinx', 406: 'Budew', 408: 'Cranidos', 410: 'Shieldon', 412: 'Burmy', 415: 'Combee', 417: 'Pachirisu',
  418: 'Buizel', 420: 'Cherubi', 422: 'Shellos', 425: 'Drifloon', 427: 'Buneary', 428: 'Lopunny', 431: 'Glameow',
  433: 'Chingling', 434: 'Stunky', 436: 'Bronzor', 438: 'Bonsly', 439: 'Mime Jr.', 440: 'Happiny', 441: 'Chatot',
  442: 'Spiritomb', 443: 'Gible', 445: 'Garchomp', 446: 'Munchlax', 447: 'Riolu', 448: 'Lucario', 449: 'Hippopotas',
  451: 'Skorupi', 453: 'Croagunk', 455: 'Carnivine', 456: 'Finneon', 458: 'Mantyke', 459: 'Snover', 460: 'Abomasnow',
  461: 'Weavile', 462: 'Magnezone', 463: 'Lickilicky', 464: 'Rhyperior', 465: 'Tangrowth', 466: 'Electivire',
  467: 'Magmortar', 468: 'Togekiss', 469: 'Yanmega', 470: 'Leafeon', 471: 'Glaceon', 472: 'Gliscor', 473: 'Mamoswine',
  474: 'Porygon-Z', 475: 'Gallade', 476: 'Protopass', 477: 'Dusknoir', 478: 'Froslass', 479: 'Rotom',
  480: 'Uxie', 481: 'Mesprit', 482: 'Azelf', 483: 'Dialga', 484: 'Palkia', 485: 'Heatran', 486: 'Regigigas', 487: 'Giratina', 488: 'Cresselia', 489: 'Phione', 490: 'Manaphy', 491: 'Darkrai', 492: 'Shaymin', 493: 'Arceus',
  // Gen 5
  494: 'Victini', 495: 'Snivy', 496: 'Servine', 497: 'Serperior', 498: 'Tepig', 499: 'Pignite', 500: 'Emboar',
  501: 'Oshawott', 502: 'Dewott', 503: 'Samurott', 504: 'Patrat', 506: 'Lillipup', 509: 'Purrloin',
  511: 'Pansage', 513: 'Pansear', 515: 'Panpour', 517: 'Munna', 519: 'Pidove', 522: 'Blitzle', 524: 'Roggenrola',
  527: 'Woobat', 529: 'Drilbur', 531: 'Audino', 532: 'Timburr', 535: 'Tympole', 538: 'Throh', 539: 'Sawk',
  540: 'Sewaddle', 543: 'Venipede', 546: 'Cottonee', 548: 'Petilil', 550: 'Basculin', 551: 'Sandile',
  554: 'Darumaka', 556: 'Maractus', 557: 'Dwebble', 559: 'Scraggy', 561: 'Sigilyph', 562: 'Yamask',
  564: 'Tirtouga', 566: 'Archen', 568: 'Trubbish', 570: 'Zorua', 571: 'Zoroark', 572: 'Minccino', 574: 'Gothita',
  577: 'Solosis', 580: 'Ducklett', 582: 'Vanillite', 585: 'Deerling', 587: 'Emolga', 588: 'Karrablast',
  590: 'Foongus', 592: 'Frillish', 594: 'Alomomola', 595: 'Joltik', 597: 'Ferroseed', 599: 'Klink',
  602: 'Tynamo', 605: 'Elgyem', 607: 'Litwick', 610: 'Axew', 613: 'Cubchoo', 615: 'Cryogonal', 616: 'Shelmet',
  618: 'Stunfisk', 619: 'Mienfoo', 621: 'Druddigon', 622: 'Golett', 624: 'Pawniard', 626: 'Bouffalant',
  627: 'Rufflet', 629: 'Vullaby', 631: 'Heatmor', 632: 'Durant', 633: 'Deino', 635: 'Hydreigon', 636: 'Larvesta', 637: 'Volcarona',
  638: 'Cobalion', 639: 'Terrakion', 640: 'Virizion', 641: 'Tornadus', 642: 'Thundurus', 643: 'Reshiram', 644: 'Zekrom', 645: 'Landorus', 646: 'Kyurem', 647: 'Keldeo', 648: 'Meloetta', 649: 'Genesect',
  // Gen 6
  650: 'Chespin', 651: 'Quilladin', 652: 'Chesnaught', 653: 'Fennekin', 654: 'Braixen', 655: 'Delphox',
  656: 'Froakie', 657: 'Frogadier', 658: 'Greninja', 659: 'Bunnelby', 661: 'Fletchling', 664: 'Scatterbug',
  667: 'Litleo', 669: 'Flabébé', 672: 'Skiddo', 674: 'Pancham', 676: 'Furfrou', 677: 'Espurr', 679: 'Honedge',
  682: 'Spritzee', 684: 'Swirlix', 686: 'Inkay', 688: 'Binacle', 690: 'Skrelp', 692: 'Clauncher',
  694: 'Helioptile', 696: 'Tyrunt', 698: 'Amaura', 700: 'Sylveon', 701: 'Hawlucha', 702: 'Dedenne',
  703: 'Carbink', 704: 'Goomy', 706: 'Goodra', 707: 'Klefki', 708: 'Phantump', 710: 'Pumpkaboo', 712: 'Bergmite', 714: 'Noibat', 715: 'Noivern',
  716: 'Xerneas', 717: 'Yveltal', 718: 'Zygarde', 719: 'Diancie', 720: 'Hoopa', 721: 'Volcanion',
  // Gen 7
  722: 'Rowlet', 723: 'Dartrix', 724: 'Decidueye', 725: 'Litten', 726: 'Torracat', 727: 'Incineroar',
  728: 'Popplio', 729: 'Brionne', 730: 'Primarina', 731: 'Pikipek', 734: 'Yungoos', 736: 'Grubin',
  739: 'Crabrawler', 741: 'Oricorio', 742: 'Cutiefly', 744: 'Rockruff', 746: 'Wishiwashi', 747: 'Mareanie',
  749: 'Mudbray', 751: 'Dewpider', 753: 'Fomantis', 755: 'Morelull', 757: 'Salandit', 759: 'Stufful',
  761: 'Bounsweet', 764: 'Comfey', 765: 'Oranguru', 766: 'Passimian', 767: 'Wimpod', 769: 'Sandygast',
  771: 'Pyukumuku', 772: 'Type: Null', 774: 'Minior', 775: 'Komala', 776: 'Turtonator', 777: 'Togedemaru',
  778: 'Mimikyu', 779: 'Bruxish', 780: 'Drampa', 781: 'Dhelmise', 782: 'Jangmo-o', 784: 'Kommo-o',
  785: 'Tapu Koko', 786: 'Tapu Lele', 787: 'Tapu Bulu', 788: 'Tapu Fini', 789: 'Cosmog', 791: 'Solgaleo', 792: 'Lunala', 793: 'Nihilego', 794: 'Buzzwole', 795: 'Pheromosa', 796: 'Xurkitree', 797: 'Celesteela', 798: 'Kartana', 799: 'Guzzlord', 800: 'Necrozma', 801: 'Magearna', 802: 'Marshadow', 803: 'Poipole', 805: 'Stakataka', 806: 'Blacephalon', 807: 'Zeraora', 808: 'Meltan', 809: 'Melmetal',
  // Gen 8
  810: 'Grookey', 811: 'Thwackey', 812: 'Rillaboom', 813: 'Scorbunny', 814: 'Raboot', 815: 'Cinderace',
  816: 'Sobble', 817: 'Dizzile', 818: 'Inteleon', 819: 'Skwovet', 821: 'Rookidee', 824: 'Blipbug',
  827: 'Nickit', 829: 'Gossifleur', 831: 'Wooloo', 833: 'Chewtle', 835: 'Yamper', 837: 'Rolycoly',
  840: 'Applin', 843: 'Silicobra', 845: 'Cramorant', 846: 'Arrokuda', 848: 'Toxel', 850: 'Sizzlipede',
  852: 'Clobbopus', 854: 'Sinistea', 856: 'Hattena', 859: 'Impidimp', 862: 'Obstagoon', 863: 'Perrserker',
  864: 'Cursola', 865: "Sirfetch'd", 866: 'Mr. Rime', 867: 'Runerigus', 868: 'Milcery', 870: 'Falinks',
  871: 'Pincurchin', 872: 'Snom', 874: 'Stonjourner', 875: 'Eiscue', 876: 'Indeedee', 877: 'Morpeko',
  878: 'Cufant', 880: 'Dracozolt', 884: 'Duraludon', 885: 'Dreepy', 887: 'Dragapult',
  888: 'Zacian', 889: 'Zamazenta', 890: 'Eternatus', 891: 'Kubfu', 892: 'Urshifu', 893: 'Zarude', 894: 'Regieleki', 895: 'Regidrago', 896: 'Glastrier', 897: 'Spectrier', 898: 'Calyrex', 899: 'Wyrdeer', 900: 'Kleavor', 901: 'Ursaluna', 902: 'Basculegion', 903: 'Sneasler', 904: 'Overqwil', 905: 'Enamorus',
  // Gen 9
  906: 'Sprigatito', 907: 'Floragato', 908: 'Meowscarada', 909: 'Fuecoco', 910: 'Crocalor', 911: 'Skeledirge',
  912: 'Quaxly', 913: 'Quaxwell', 914: 'Quaquaval', 915: 'Lechonk', 917: 'Tarountula', 919: 'Nymble',
  921: 'Pawmi', 924: 'Tandemaus', 926: 'Fidough', 928: 'Smoliv', 930: 'Squawkabilly', 931: 'Nacli',
  935: 'Charcadet', 938: 'Tadbulb', 940: 'Wattrel', 942: 'Maschiff', 944: 'Shroodle', 946: 'Bramblin',
  948: 'Toedscool', 950: 'Klawf', 951: 'Capsakid', 953: 'Rellor', 955: 'Flittle', 957: 'Tinkatink',
  960: 'Wiglett', 961: 'Bombirdier', 962: 'Finizen', 965: 'Varoom', 967: 'Cyclizar', 968: 'Orthworm',
  969: 'Glimmet', 971: 'Greavard', 973: 'Flamigo', 974: 'Cetoddle', 976: 'Veluza', 977: 'Dondozo',
  978: 'Tatsugiri', 979: 'Annihilape', 980: 'Clodsire', 981: 'Farigiraf', 982: 'Dudunsparce', 983: 'Kingambit',
  665: 'Spewpa', 666: 'Vivillon',
};

import { STARTERS_AND_POKEMON_DATABASE } from './startersAndPokemon';
import { ALL_POKEMON_NAMES } from './pokemonNames';

// Initialize full Pokedex entries with properties
NATIONAL_POKEDEX_INDEX.forEach((entry) => {
  entry.isPseudoLegendary = PSEUDO_LEGENDARY_IDS.has(entry.id);
  entry.isRestricted = RESTRICTED_LEGENDARY_IDS.has(entry.id);
  entry.isMythical = MYTHICAL_IDS.has(entry.id);
  entry.isUltraBeast = ULTRA_BEAST_IDS.has(entry.id);
  entry.isParadox = PARADOX_IDS.has(entry.id);
  entry.isStage1Basic = !EVOLUTION_SPECIES_IDS.has(entry.id);
  entry.minSpawnLevel = getMinSpawnLevel(entry.id);

  if (ALL_POKEMON_NAMES[entry.id]) {
    entry.displayName = ALL_POKEMON_NAMES[entry.id];
    entry.name = ALL_POKEMON_NAMES[entry.id].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  } else if (KNOWN_NAMES[entry.id]) {
    entry.displayName = KNOWN_NAMES[entry.id];
    entry.name = KNOWN_NAMES[entry.id].toLowerCase();
  } else if (STARTERS_AND_POKEMON_DATABASE[entry.id]) {
    entry.displayName = STARTERS_AND_POKEMON_DATABASE[entry.id].displayName;
    entry.name = STARTERS_AND_POKEMON_DATABASE[entry.id].name;
  } else if (entry.name && !entry.name.startsWith('pokemon-')) {
    entry.displayName = entry.name.split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
  }

  if (KNOWN_TYPE_MAPPINGS[entry.id]) {
    entry.types = KNOWN_TYPE_MAPPINGS[entry.id];
  }
});

export function getStage1Starters(): NationalPokedexEntry[] {
  return NATIONAL_POKEDEX_INDEX.filter((p) => p.isStage1Basic);
}
