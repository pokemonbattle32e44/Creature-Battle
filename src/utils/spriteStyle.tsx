import React, { createContext, useContext } from 'react';

export type SpriteStyle = 'modern' | 'pixel';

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
  isShiny?: boolean;
  isMega?: boolean;
  isDynamax?: boolean;
  isGigantamax?: boolean;
  sprites?: {
    front?: string;
    back?: string;
    animatedFront?: string;
    animatedBack?: string;
    artwork?: string;
  };
};

const POKEAPI_SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
const SHOWDOWN_GIF_REGEX = /\/other\/showdown\/(back\/)?(shiny\/)?(\d+)\.gif(?:\?.*)?$/i;

function getPokemonId(pokemon?: SpriteCarrier | null): number | null {
  if (!pokemon) return null;
  if (typeof pokemon.pokedexId === 'number') return pokemon.pokedexId;
  if (typeof pokemon.id === 'number') return pokemon.id;
  return null;
}

function isSpecialBoss(pokemon?: SpriteCarrier | null): boolean {
  if (!pokemon) return false;
  const id = getPokemonId(pokemon);
  const name = (pokemon.name || '').toLowerCase();
  return id === 0 || id === 9999 || name === 'missingno' || name === 'ghost';
}

function extractShowdownFormId(url?: string): number | null {
  if (!url) return null;
  const match = url.match(SHOWDOWN_GIF_REGEX);
  if (!match) return null;
  const parsed = Number(match[3]);
  return Number.isFinite(parsed) ? parsed : null;
}

function rewriteShowdownToPixelPng(url: string, forceBack?: boolean, forceShiny?: boolean): string {
  const match = url.match(SHOWDOWN_GIF_REGEX);
  if (!match) return url;
  const isBack = forceBack !== undefined ? forceBack : Boolean(match[1]);
  const isShiny = forceShiny !== undefined ? forceShiny : Boolean(match[2]);
  const id = match[3];
  return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${isShiny ? 'shiny/' : ''}${id}.png`;
}

export function getPokemonFallbackSprite(
  pokemon: SpriteCarrier | null | undefined,
  slot: 'front' | 'back' | 'artwork',
  spriteStyle: SpriteStyle
): string {
  if (!pokemon || !pokemon.sprites) return '';
  const { sprites } = pokemon;
  if (spriteStyle === 'modern') {
    return (slot === 'back' ? sprites.back || sprites.front : sprites.front) || sprites.artwork || '';
  }

  const isBack = slot === 'back';
  const isShiny = Boolean(pokemon.isShiny || sprites.front?.includes('/shiny/'));

  if (isSpecialBoss(pokemon)) {
    return (isBack ? sprites.back : sprites.front) || sprites.front || '';
  }

  const frontFormId = extractShowdownFormId(sprites.front) || extractShowdownFormId(sprites.animatedFront);
  const baseId = getPokemonId(pokemon);
  const targetId = frontFormId && frontFormId > 10000 ? frontFormId : baseId;

  if (targetId && targetId > 0) {
    if (isBack) {
      return `${POKEAPI_SPRITE_BASE}/back/${isShiny ? 'shiny/' : ''}${targetId}.png`;
    }
    return `${POKEAPI_SPRITE_BASE}/${isShiny ? 'shiny/' : ''}${targetId}.png`;
  }

  if (sprites.front) {
    return rewriteShowdownToPixelPng(sprites.front, false, isShiny);
  }
  return '';
}

export function getPokemonDisplaySprite(
  pokemon: SpriteCarrier | null | undefined,
  slot: 'front' | 'back' | 'artwork',
  spriteStyle: SpriteStyle
): string {
  if (!pokemon || !pokemon.sprites) return '';
  const { sprites } = pokemon;

  if (spriteStyle === 'modern') {
    if (slot === 'artwork') {
      return sprites.artwork || sprites.animatedFront || sprites.front || '';
    }
    if (slot === 'back') {
      return sprites.animatedBack || sprites.back || sprites.front || '';
    }
    return sprites.animatedFront || sprites.front || '';
  }

  // Pixel (Retro) mode
  const isBack = slot === 'back';
  const isShiny = Boolean(pokemon.isShiny || sprites.front?.includes('/shiny/'));

  if (isSpecialBoss(pokemon)) {
    if (isBack) {
      return sprites.back || sprites.front || '';
    }
    return sprites.front || sprites.artwork || '';
  }

  // Preserve Mega / Gigantamax / alternate form IDs when sprites come from Showdown URLs
  const formId =
    extractShowdownFormId(isBack ? sprites.animatedBack || sprites.back : sprites.animatedFront || sprites.front) ||
    extractShowdownFormId(sprites.front);

  if (pokemon.isMega || pokemon.isDynamax || (formId !== null && formId > 10000)) {
    const rawUrl = (isBack ? sprites.back || sprites.animatedBack : sprites.front || sprites.animatedFront) || sprites.front || '';
    if (SHOWDOWN_GIF_REGEX.test(rawUrl)) {
      return rewriteShowdownToPixelPng(rawUrl, isBack, isShiny);
    }
    if (rawUrl && rawUrl.endsWith('.png')) {
      return rawUrl;
    }
    if (formId) {
      return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${isShiny ? 'shiny/' : ''}${formId}.png`;
    }
  }

  const id = getPokemonId(pokemon);
  if (id && id > 0) {
    // Detail/artwork views use crisp pixel PNG instead of official artwork
    if (slot === 'artwork') {
      return `${POKEAPI_SPRITE_BASE}/${isShiny ? 'shiny/' : ''}${id}.png`;
    }

    // Gen 1–5 (#1–#649) support classic animated Black/White pixel sprites
    if (id <= 649) {
      return `${POKEAPI_SPRITE_BASE}/versions/generation-v/black-white/animated/${isBack ? 'back/' : ''}${isShiny ? 'shiny/' : ''}${id}.gif`;
    }

    // Gen 6–9 (#650–#1025) use crisp static pixel PNGs
    return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${isShiny ? 'shiny/' : ''}${id}.png`;
  }

  // Generic fallback: rewrite Showdown GIF if present, else use front sprite
  const candidate = (isBack ? sprites.back || sprites.front : sprites.front) || '';
  return rewriteShowdownToPixelPng(candidate, isBack, isShiny);
}
