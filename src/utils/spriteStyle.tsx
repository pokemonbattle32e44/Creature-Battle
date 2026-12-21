import React, { createContext, useContext } from 'react';
import { MEGA_EVOLUTIONS } from '../data/megaEvolutions';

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
  heldItem?: string;
  isShiny?: boolean;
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
const SHOWDOWN_GIF_REGEX = /\/other\/showdown\/(back\/)?(shiny\/)?(\d+)\.gif(?:\?.*)?$/i;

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
  const match = mega.sprites.front.match(/\/(\d+)\.(?:gif|png)(?:\?.*)?$/i);
  return match ? match[1] : null;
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
  const isBack = slot === 'back';
  const isShiny = Boolean(pokemon.isShiny || sprites.front?.includes('/shiny/'));
  const baseIdForMimikyu = getPokemonId(pokemon);
  if (baseIdForMimikyu === 778) {
    const mimikyuFormId = pokemon.disguiseBroken ? 10143 : 778;
    const shinyPath = isShiny ? 'shiny/' : '';
    if (spriteStyle === 'modern' && slot === 'artwork') {
      return `${POKEAPI_SPRITE_BASE}/other/official-artwork/${shinyPath}${mimikyuFormId}.png`;
    }
    return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${shinyPath}${mimikyuFormId}.png`;
  }

  const preferredMegaNum = getPreferredMegaFormNum(pokemon);
  if (preferredMegaNum) {
    if (spriteStyle === 'pixel') {
      return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${isShiny ? 'shiny/' : ''}${preferredMegaNum}.png`;
    }
    return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${isShiny ? 'shiny/' : ''}${preferredMegaNum}.png`;
  }

  if (spriteStyle === 'modern') {
    return (isBack ? sprites.back || sprites.front : sprites.front) || sprites.artwork || '';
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
  const isBack = slot === 'back';
  const isShiny = Boolean(pokemon.isShiny || sprites.front?.includes('/shiny/'));

  // Handle Mimikyu Disguised (778) / Busted (10143) explicitly with full shiny support
  if (getPokemonId(pokemon) === 778) {
    const mimikyuFormId = pokemon.disguiseBroken ? 10143 : 778;
    const shinyPath = isShiny ? 'shiny/' : '';
    if (spriteStyle === 'pixel') {
      return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${shinyPath}${mimikyuFormId}.png`;
    }
    if (slot === 'artwork') {
      return `${POKEAPI_SPRITE_BASE}/other/official-artwork/${shinyPath}${mimikyuFormId}.png`;
    }
    return `${POKEAPI_SPRITE_BASE}/other/showdown/${isBack ? 'back/' : ''}${shinyPath}${mimikyuFormId}.gif`;
  }

  // Show Mega Evolution sprite outside battle when player selected "Forma Mega"
  const preferredMegaNum = getPreferredMegaFormNum(pokemon);
  if (preferredMegaNum) {
    const shinyPath = isShiny ? 'shiny/' : '';
    if (spriteStyle === 'pixel') {
      return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${shinyPath}${preferredMegaNum}.png`;
    }
    if (slot === 'artwork') {
      return `${POKEAPI_SPRITE_BASE}/other/official-artwork/${shinyPath}${preferredMegaNum}.png`;
    }
    return `${POKEAPI_SPRITE_BASE}/other/showdown/${isBack ? 'back/' : ''}${shinyPath}${preferredMegaNum}.gif`;
  }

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
    if (slot === 'artwork') {
      return `${POKEAPI_SPRITE_BASE}/${isShiny ? 'shiny/' : ''}${id}.png`;
    }
    if (id <= 649) {
      return `${POKEAPI_SPRITE_BASE}/versions/generation-v/black-white/animated/${isBack ? 'back/' : ''}${isShiny ? 'shiny/' : ''}${id}.gif`;
    }
    return `${POKEAPI_SPRITE_BASE}/${isBack ? 'back/' : ''}${isShiny ? 'shiny/' : ''}${id}.png`;
  }

  const candidate = (isBack ? sprites.back || sprites.front : sprites.front) || '';
  return rewriteShowdownToPixelPng(candidate, isBack, isShiny);
}
