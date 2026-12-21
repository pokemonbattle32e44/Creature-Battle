import React, { createContext, useContext } from 'react';
import { MEGA_EVOLUTIONS } from '../data/megaEvolutions';
import { getModern3dSpriteUrl } from '../data/modern3dSpriteIndex';

export type SpriteStyle = 'modern' | 'pixel';

export const SURFING_PIKACHU_PIXEL_FRONT = 'https://i.postimg.cc/G35f5CMY/25-(3).gif';
export const SURFING_PIKACHU_PIXEL_BACK = 'https://i.postimg.cc/RCJcR52M/25-(5).gif';

interface SpriteStyleContextValue {
  spriteStyle: SpriteStyle;
  setSpriteStyle: (style: SpriteStyle) => void;
}

const SpriteStyleContext = createContext<SpriteStyleContextValue>({
  spriteStyle: 'modern',
  setSpriteStyle: () => {},
});

export const SpriteStyleProvider: React.FC<{
  value: SpriteStyleContextValue;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <SpriteStyleContext.Provider value={value}>
    {children}
  </SpriteStyleContext.Provider>
);

export function useSpriteStyle(): SpriteStyleContextValue {
  return useContext(SpriteStyleContext);
}

type SpriteCarrier = {
  id?: number;
  pokedexId?: number;
  name?: string;
  heldItem?: string;
  isShiny?: boolean;
  isSurfingPikachu?: boolean;
  isMega?: boolean;
  preferMegaForm?: boolean;
  isDynamax?: boolean;
  isGigantamax?: boolean;
  disguiseBroken?: boolean;
  sprites?: {
    front?: string;
    back?: string;
    animatedFront?: string;
    animatedBack?: string;
    artwork?: string;
  };
};

const POKEAPI_SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
const ANIMATED_URL_REGEX = /\/(?:other\/showdown|versions\/generation-(?:viii|ix)\/[a-z-]+)\/(back\/)?(shiny\/)?(\d+)\.(?:gif|webp)(?:\?.*)?$/i;

function getPokemonId(pokemon?: SpriteCarrier | null): number | null {
  if (!pokemon) return null;
  if (typeof pokemon.pokedexId === 'number') return pokemon.pokedexId;
  if (typeof pokemon.id === 'number') return pokemon.id;
  return null;
}

function getPreferredMegaFormNum(pokemon?: SpriteCarrier | null): string | null {
  if (!pokemon || pokemon.isMega || pokemon.isDynamax || !pokemon.preferMegaForm || !pokemon.heldItem) {
    return null;
  }
  const baseId = getPokemonId(pokemon);
  if (!baseId) return null;
  const mega = Object.values(MEGA_EVOLUTIONS).find(
    (m) => m.baseSpeciesId === baseId && m.requiredMegaStone === pokemon.heldItem
  );
  if (!mega) return null;
  const match = mega.sprites.front.match(/\/(\d+)\.(?:gif|webp|png)(?:\?.*)?$/i);
  return match ? match[1] : null;
}

function extractFormIdFromUrl(url?: string): number | null {
  if (!url) return null;
  const match = url.match(ANIMATED_URL_REGEX);
  if (match) {
    const parsed = Number(match[3]);
    return Number.isFinite(parsed) ? parsed : null;
  }
  const generic = url.match(/\/(\d+)\.(?:gif|webp|png)(?:\?.*)?$/i);
  if (generic) {
    const parsed = Number(generic[1]);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function resolveEffectiveFormId(pokemon: SpriteCarrier, isBack: boolean): number | null {
  const baseId = getPokemonId(pokemon);
  if (baseId === 778) {
    return pokemon.disguiseBroken ? 10143 : 778;
  }
  const preferredMegaNum = getPreferredMegaFormNum(pokemon);
  if (preferredMegaNum) {
    return Number(preferredMegaNum);
  }
  if (pokemon.isMega || pokemon.isDynamax) {
    const fromSprite =
      extractFormIdFromUrl(isBack ? pokemon.sprites?.animatedBack || pokemon.sprites?.back : pokemon.sprites?.animatedFront || pokemon.sprites?.front) ||
      extractFormIdFromUrl(pokemon.sprites?.front);
    if (fromSprite && fromSprite > 10000) return fromSprite;
  }
  const formFromUrl =
    extractFormIdFromUrl(isBack ? pokemon.sprites?.animatedBack || pokemon.sprites?.back : pokemon.sprites?.animatedFront || pokemon.sprites?.front) ||
    extractFormIdFromUrl(pokemon.sprites?.front);
  if (formFromUrl && formFromUrl > 10000) return formFromUrl;
  return baseId;
}

function rewriteAnimatedToPixelPng(url: string, forceBack?: boolean, forceShiny?: boolean): string {
  const match = url.match(ANIMATED_URL_REGEX);
  if (!match) return url;
  const isBack = forceBack !== undefined ? forceBack : Boolean(match[1]);
  const isShiny = forceShiny !== undefined ? forceShiny : Boolean(match[2]);
  const id = match[3];
  return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${isShiny ? 'shiny/' : ''}${id}.png`;
}

export function shouldShowSurfboardOverlay(
  pokemon: SpriteCarrier | null | undefined,
  spriteStyle: SpriteStyle
): boolean {
  return Boolean(pokemon?.isSurfingPikachu && spriteStyle === 'modern');
}

export function getPokemonFallbackSprite(
  pokemon: SpriteCarrier | null | undefined,
  slot: 'front' | 'back' | 'artwork',
  spriteStyle: SpriteStyle
): string {
  if (!pokemon) return '';
  const sprites = pokemon.sprites || {};
  const isBack = slot === 'back';
  const isShiny = Boolean(pokemon.isShiny || sprites.front?.includes('/shiny/'));

  if (pokemon.isSurfingPikachu && spriteStyle === 'pixel') {
    return isBack ? SURFING_PIKACHU_PIXEL_BACK : SURFING_PIKACHU_PIXEL_FRONT;
  }

  const effectiveId = resolveEffectiveFormId(pokemon, isBack);
  const shinyPath = isShiny ? 'shiny/' : '';

  if (spriteStyle === 'modern') {
    if (pokemon.isSurfingPikachu) {
      return `${POKEAPI_SPRITE_BASE}/other/showdown/${isBack ? 'back/' : ''}${shinyPath}25.gif`;
    }
    if (effectiveId && effectiveId > 0) {
      return `${POKEAPI_SPRITE_BASE}/other/showdown/${isBack ? 'back/' : ''}${shinyPath}${effectiveId}.gif`;
    }
    return (isBack ? sprites.back || sprites.front : sprites.front) || sprites.artwork || '';
  }

  if (effectiveId && effectiveId > 0) {
    return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${shinyPath}${effectiveId}.png`;
  }

  if (sprites.front) {
    return rewriteAnimatedToPixelPng(sprites.front, isBack, isShiny);
  }
  return '';
}

export function getPokemonDisplaySprite(
  pokemon: SpriteCarrier | null | undefined,
  slot: 'front' | 'back' | 'artwork',
  spriteStyle: SpriteStyle
): string {
  if (!pokemon) return '';
  const sprites = pokemon.sprites || {};
  const isBack = slot === 'back';
  const isShiny = Boolean(pokemon.isShiny || sprites.front?.includes('/shiny/'));
  const shinyPath = isShiny ? 'shiny/' : '';

  // Custom Surfing Pikachu pixel sprites provided by the user
  if (pokemon.isSurfingPikachu && spriteStyle === 'pixel') {
    return isBack ? SURFING_PIKACHU_PIXEL_BACK : SURFING_PIKACHU_PIXEL_FRONT;
  }

  const effectiveId = resolveEffectiveFormId(pokemon, isBack);

  // Modern 3D style: exact priority order:
  // Legends: Z-A -> Scarlet & Violet -> Sword & Shield -> Legends: Arceus -> Pokémon Champions
  if (spriteStyle === 'modern') {
    if (pokemon.isSurfingPikachu) {
      const pika3d = getModern3dSpriteUrl(25, { back: isBack, shiny: isShiny });
      return pika3d || `${POKEAPI_SPRITE_BASE}/other/showdown/${isBack ? 'back/' : ''}${shinyPath}25.gif`;
    }

    if (effectiveId && effectiveId > 0) {
      const modern3d = getModern3dSpriteUrl(effectiveId, { back: isBack, shiny: isShiny });
      if (modern3d) return modern3d;
    }

    if (slot === 'artwork') {
      return sprites.artwork || sprites.animatedFront || sprites.front || '';
    }
    if (slot === 'back') {
      return sprites.animatedBack || sprites.back || sprites.front || '';
    }
    return sprites.animatedFront || sprites.front || '';
  }

  // Pixel (Retro) mode
  const baseId = getPokemonId(pokemon);
  if (baseId === 778) {
    const mimikyuFormId = pokemon.disguiseBroken ? 10143 : 778;
    return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${shinyPath}${mimikyuFormId}.png`;
  }

  if (effectiveId && (pokemon.isMega || pokemon.isDynamax || effectiveId > 10000)) {
    return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${shinyPath}${effectiveId}.png`;
  }

  if (baseId && baseId > 0) {
    if (slot === 'artwork') {
      return `${POKEAPI_SPRITE_BASE}/${shinyPath}${baseId}.png`;
    }
    if (baseId <= 649) {
      return `${POKEAPI_SPRITE_BASE}/versions/generation-v/black-white/animated/${isBack ? 'back/' : ''}${shinyPath}${baseId}.gif`;
    }
    return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${shinyPath}${baseId}.png`;
  }

  const candidate = (isBack ? sprites.back || sprites.front : sprites.front) || '';
  return rewriteAnimatedToPixelPng(candidate, isBack, isShiny);
}
