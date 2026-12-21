import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Users,
  ArrowUp,
  ArrowDown,
  Package,
  ArrowRightLeft,
  GripVertical,
  Zap,
  Sparkles,
} from 'lucide-react';
import { PokemonInstance } from '../types/pokemon';
import { TYPE_COLORS, TYPE_NAMES_PT } from '../data/typeChart';
import { getMove } from '../data/movesData';
import { MEGA_EVOLUTIONS } from '../data/megaEvolutions';
import { soundEngine } from '../utils/soundEngine';
import { RarityBadge } from './RarityBadge';
import { getPokemonSpriteStyle } from '../data/startersAndPokemon';
import { useSpriteStyle, getPokemonDisplaySprite, getPokemonFallbackSprite, shouldShowSurfboardOverlay } from '../utils/spriteStyle';
import { SurfboardUnderlay } from './SurfboardUnderlay';
import { ITEMS_DATABASE } from '../data/itemsData';

interface TeamViewProps {
  playerTeam: PokemonInstance[];
  pcBox: PokemonInstance[];
  onUpdateTeamAndBox: (team: PokemonInstance[], box: PokemonInstance[]) => void;
  onManualEvolve?: (source: 'team' | 'box', index: number) => void;
  onBack: () => void;
}

interface DragPayload {
  source: 'team' | 'box';
  index: number;
  pokemon: PokemonInstance;
}

interface DropHoverState {
  area: 'team' | 'box';
  index?: number;
}

export const TeamView: React.FC<TeamViewProps> = ({
  playerTeam,
  pcBox,
  onUpdateTeamAndBox,
  onManualEvolve,
  onBack,
}) => {
  const { spriteStyle } = useSpriteStyle();
  const [selectedBoxIndex, setSelectedBoxIndex] = useState(0); // Box 1 to 5
  const [selectedSource, setSelectedSource] = useState<'team' | 'box'>('team');
  const [selectedTeamIndex, setSelectedTeamIndex] = useState(0);
  const [selectedBoxPkmnIndex, setSelectedBoxPkmnIndex] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Unified Pointer / Touch Drag & Drop State
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dropHover, setDropHover] = useState<DropHoverState | null>(null);

  // Tap-to-swap mode (super handy on small screens too!)
  const [swapSource, setSwapSource] = useState<{ source: 'team' | 'box'; index: number } | null>(null);

  const dragStateRef = useRef<{
    active: boolean;
    payload: DragPayload | null;
    startX: number;
    startY: number;
    timer: ReturnType<typeof setTimeout> | null;
    pointerType: string;
  }>({
    active: false,
    payload: null,
    startX: 0,
    startY: 0,
    timer: null,
    pointerType: 'mouse',
  });
  const justDraggedAtRef = useRef<number>(0);

  const safeTeam = Array.isArray(playerTeam) ? playerTeam.filter(Boolean) : [];
  const safePcBox = Array.isArray(pcBox) ? pcBox.filter(Boolean) : [];
  const safeTeamRef = useRef(safeTeam);
  const safeBoxRef = useRef(safePcBox);
  safeTeamRef.current = safeTeam;
  safeBoxRef.current = safePcBox;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const selectedPokemon =
    selectedSource === 'team'
      ? safeTeam[selectedTeamIndex] || safeTeam[0] || null
      : selectedBoxPkmnIndex !== null
      ? safePcBox[selectedBoxPkmnIndex] || safeTeam[0] || null
      : safeTeam[0] || null;

  const performTransfer = (
    payload: { source: 'team' | 'box'; index: number },
    target: DropHoverState
  ) => {
    const newTeam = [...safeTeamRef.current];
    const newBox = [...safeBoxRef.current];

    if (target.area === 'team' && typeof target.index === 'number') {
      const targetIdx = target.index;
      if (payload.source === 'team') {
        if (payload.index === targetIdx) return;
        if (payload.index < 0 || payload.index >= newTeam.length) return;
        const clampedTarget = Math.min(targetIdx, newTeam.length - 1);
        if (clampedTarget === payload.index) return;
        const temp = newTeam[payload.index];
        newTeam[payload.index] = newTeam[clampedTarget];
        newTeam[clampedTarget] = temp;
        soundEngine.playClick();
        onUpdateTeamAndBox(newTeam, newBox);
        setSelectedSource('team');
        setSelectedTeamIndex(clampedTarget);
        return;
      }

      // Box -> Team
      const boxPkmn = newBox[payload.index];
      if (!boxPkmn) return;
      if (targetIdx < newTeam.length) {
        const displaced = newTeam[targetIdx];
        newTeam[targetIdx] = boxPkmn;
        newBox[payload.index] = displaced;
        soundEngine.playCatchSuccess();
        onUpdateTeamAndBox(newTeam, newBox);
        setSelectedSource('team');
        setSelectedTeamIndex(targetIdx);
        showToast(`Trocou ${displaced.displayName} por ${boxPkmn.displayName}!`);
      } else if (newTeam.length < 6) {
        newBox.splice(payload.index, 1);
        newTeam.push(boxPkmn);
        soundEngine.playCatchSuccess();
        onUpdateTeamAndBox(newTeam, newBox);
        setSelectedSource('team');
        setSelectedTeamIndex(newTeam.length - 1);
        showToast(`${boxPkmn.displayName} entrou na equipe!`);
      } else {
        soundEngine.playHit('notVery');
        showToast('Equipe cheia (máx. 6). Solte sobre um Pokémon para trocar!');
      }
      return;
    }

    if (target.area === 'box') {
      const realTargetIdx = target.index;
      if (typeof realTargetIdx === 'number' && realTargetIdx < newBox.length) {
        if (payload.source === 'box') {
          if (payload.index === realTargetIdx) return;
          if (!newBox[payload.index] || !newBox[realTargetIdx]) return;
          const temp = newBox[payload.index];
          newBox[payload.index] = newBox[realTargetIdx];
          newBox[realTargetIdx] = temp;
          soundEngine.playClick();
          onUpdateTeamAndBox(newTeam, newBox);
          setSelectedSource('box');
          setSelectedBoxPkmnIndex(realTargetIdx);
          return;
        }

        // Team -> occupied Box slot (swap)
        const teamPkmn = newTeam[payload.index];
        const boxPkmn = newBox[realTargetIdx];
        if (!teamPkmn || !boxPkmn) return;
        newTeam[payload.index] = boxPkmn;
        newBox[realTargetIdx] = teamPkmn;
        soundEngine.playCatchSuccess();
        onUpdateTeamAndBox(newTeam, newBox);
        setSelectedSource('team');
        setSelectedTeamIndex(payload.index);
        showToast(`Trocou ${teamPkmn.displayName} por ${boxPkmn.displayName}!`);
      } else {
        // Empty box slot / box area
        if (payload.source === 'team') {
          if (newTeam.length <= 1) {
            soundEngine.playHit('notVery');
            showToast('Você precisa manter pelo menos 1 Pokémon na equipe!');
            return;
          }
          const moved = newTeam[payload.index];
          if (!moved) return;
          const filteredTeam = newTeam.filter((_, i) => i !== payload.index);
          newBox.push(moved);
          soundEngine.playClick();
          onUpdateTeamAndBox(filteredTeam, newBox);
          setSelectedSource('box');
          setSelectedBoxPkmnIndex(newBox.length - 1);
          setSelectedTeamIndex(0);
          showToast(`${moved.displayName} movido para a Box!`);
        } else if (payload.source === 'box') {
          const [moved] = newBox.splice(payload.index, 1);
          if (!moved) return;
          newBox.push(moved);
          soundEngine.playClick();
          onUpdateTeamAndBox(newTeam, newBox);
          setSelectedSource('box');
          setSelectedBoxPkmnIndex(newBox.length - 1);
        }
      }
    }
  };

  const resolveDropTargetAtPoint = (x: number, y: number): DropHoverState | null => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    if (!el) return null;

    const teamSlot = el.closest('[data-drop-team]') as HTMLElement | null;
    if (teamSlot) {
      const idx = Number(teamSlot.getAttribute('data-drop-team'));
      if (!Number.isNaN(idx)) return { area: 'team', index: idx };
    }

    const boxSlot = el.closest('[data-drop-box]') as HTMLElement | null;
    if (boxSlot) {
      const idx = Number(boxSlot.getAttribute('data-drop-box'));
      if (!Number.isNaN(idx)) return { area: 'box', index: idx };
    }

    const boxEmpty = el.closest('[data-drop-box-empty]') as HTMLElement | null;
    if (boxEmpty) {
      return { area: 'box' };
    }

    return null;
  };

  const performTransferRef = useRef(performTransfer);
  performTransferRef.current = performTransfer;

  const cancelPendingTimer = () => {
    if (dragStateRef.current.timer) {
      clearTimeout(dragStateRef.current.timer);
      dragStateRef.current.timer = null;
    }
  };

  const activateDrag = (payload: DragPayload, x: number, y: number) => {
    cancelPendingTimer();
    dragStateRef.current.active = true;
    dragStateRef.current.payload = payload;
    setSwapSource(null);
    setDragging(payload);
    setDragPos({ x, y });
    setDropHover(resolveDropTargetAtPoint(x, y));
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // ignore vibration unsupported errors
      }
    }
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state.payload) return;

      const dx = e.clientX - state.startX;
      const dy = e.clientY - state.startY;
      const dist = Math.hypot(dx, dy);

      if (!state.active) {
        if (state.pointerType === 'mouse' && dist >= 6) {
          activateDrag(state.payload, e.clientX, e.clientY);
        } else if (state.pointerType !== 'mouse' && dist >= 10) {
          // User is scrolling vertically on touch before long-press triggered
          cancelPendingTimer();
          state.payload = null;
        }
        return;
      }

      setDragPos({ x: e.clientX, y: e.clientY });
      setDropHover(resolveDropTargetAtPoint(e.clientX, e.clientY));
    };

    const onTouchMove = (e: TouchEvent) => {
      if (dragStateRef.current.active) {
        e.preventDefault();
      }
    };

    const finishDrag = (e: PointerEvent) => {
      const state = dragStateRef.current;
      cancelPendingTimer();
      if (state.active && state.payload) {
        const target = resolveDropTargetAtPoint(e.clientX, e.clientY);
        if (target) {
          performTransferRef.current(state.payload, target);
        }
        justDraggedAtRef.current = Date.now();
      }
      state.active = false;
      state.payload = null;
      setDragging(null);
      setDropHover(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    window.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      cancelPendingTimer();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  const beginPointerDrag = (
    e: React.PointerEvent,
    payload: DragPayload,
    immediateTouch = false
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelPendingTimer();
    dragStateRef.current = {
      active: false,
      payload,
      startX: e.clientX,
      startY: e.clientY,
      timer: null,
      pointerType: e.pointerType,
    };

    if (immediateTouch && e.pointerType !== 'mouse') {
      // Grabbed directly on grip handle -> instant drag on mobile!
      activateDrag(payload, e.clientX, e.clientY);
    } else if (e.pointerType !== 'mouse') {
      // Long-press on card body lets users still scroll the box normally
      const cx = e.clientX;
      const cy = e.clientY;
      dragStateRef.current.timer = setTimeout(() => {
        if (dragStateRef.current.payload && !dragStateRef.current.active) {
          activateDrag(payload, cx, cy);
        }
      }, 180);
    }
  };

  const handleSlotClick = (source: 'team' | 'box', index: number) => {
    if (Date.now() - justDraggedAtRef.current < 220) return;
    soundEngine.playClick();

    // If user is in tap-to-swap mode, tapping another slot swaps them!
    if (swapSource) {
      if (swapSource.source === source && swapSource.index === index) {
        setSwapSource(null);
        return;
      }
      performTransfer(swapSource, { area: source, index });
      setSwapSource(null);
      return;
    }

    if (source === 'team') {
      setSelectedSource('team');
      setSelectedTeamIndex(index);
    } else {
      setSelectedSource('box');
      setSelectedBoxPkmnIndex(index);
    }
  };

  const handleSwapOrder = (index: number, direction: 'up' | 'down') => {
    soundEngine.playClick();
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= safeTeam.length) return;

    const newTeam = [...safeTeam];
    const temp = newTeam[index];
    newTeam[index] = newTeam[newIndex];
    newTeam[newIndex] = temp;

    onUpdateTeamAndBox(newTeam, safePcBox);
    setSelectedSource('team');
    setSelectedTeamIndex(newIndex);
  };

  const handleDepositToBox = (teamIdx: number) => {
    if (safeTeam.length <= 1) {
      soundEngine.playHit('notVery');
      showToast('Você precisa ter pelo menos 1 Pokémon no seu time!');
      return;
    }
    soundEngine.playClick();
    const target = safeTeam[teamIdx];
    const newTeam = safeTeam.filter((_, idx) => idx !== teamIdx);
    const newBox = [...safePcBox, target];

    onUpdateTeamAndBox(newTeam, newBox);
    setSelectedTeamIndex(0);
    setSelectedSource('team');
    setSwapSource(null);
    showToast(`${target.displayName} movido para a Box.`);
  };

  const handleWithdrawToTeam = (boxIdx: number) => {
    if (safeTeam.length >= 6) {
      // Enter tap-to-swap mode so user can immediately pick which team slot to replace!
      setSwapSource({ source: 'box', index: boxIdx });
      showToast('Equipe cheia! Toque em um Pokémon da equipe para trocar.');
      return;
    }
    soundEngine.playClick();
    const target = safePcBox[boxIdx];
    if (!target) return;
    const newBox = safePcBox.filter((_, idx) => idx !== boxIdx);
    const newTeam = [...safeTeam, target];

    onUpdateTeamAndBox(newTeam, newBox);
    setSelectedBoxPkmnIndex(null);
    setSelectedSource('team');
    setSelectedTeamIndex(newTeam.length - 1);
    setSwapSource(null);
    showToast(`${target.displayName} adicionado à equipe!`);
  };

  // 30 per box
  const boxPageStart = selectedBoxIndex * 30;
  const currentBoxPokemon = safePcBox.slice(boxPageStart, boxPageStart + 30);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3 sm:p-5 select-none">
      {/* Floating Ghost Preview during Touch/Mouse Drag */}
      {dragging && (
        <div
          className="fixed z-[90] pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-900/95 border-2 border-indigo-400 shadow-2xl shadow-indigo-950/80"
          style={{ left: dragPos.x, top: dragPos.y }}
        >
          <div className="relative flex items-center justify-center w-11 h-11 shrink-0">
            <img
              src={getPokemonDisplaySprite(dragging.pokemon, 'front', spriteStyle)}
              alt={dragging.pokemon.displayName}
              data-pokemon-sprite="true"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const target = e.currentTarget as HTMLImageElement;
                const fb = getPokemonFallbackSprite(dragging.pokemon, 'front', spriteStyle);
                if (fb && target.src !== fb) target.src = fb;
              }}
              style={getPokemonSpriteStyle(dragging.pokemon)}
              className="w-11 h-11 object-contain relative z-10"
            />
            {shouldShowSurfboardOverlay(dragging.pokemon, spriteStyle) && (
              <SurfboardUnderlay className="w-11 h-3 absolute bottom-0 z-0" />
            )}
          </div>
          <div>
            <div className="text-xs font-black text-white capitalize leading-tight">
              {dragging.pokemon.displayName}
            </div>
            <div className="text-[10px] text-indigo-300 font-mono">
              Nv.{dragging.pokemon.level}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-4">
        {/* Top Header */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <button
            onClick={() => {
              soundEngine.playClick();
              onBack();
            }}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-800 text-xs font-bold transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar
          </button>

          <div className="flex items-center gap-2 bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-800 text-[11px] sm:text-xs font-bold text-slate-300">
            <ArrowRightLeft className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>
              Segure e arraste (ou toque em <span className="text-indigo-300">Trocar</span>) para mover Pokémon entre Equipe e Box
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="px-3 py-1.5 rounded-xl bg-indigo-600/20 text-indigo-300 border border-indigo-500/30">
              <Users className="w-3.5 h-3.5 inline mr-1" />
              Equipe {safeTeam.length}/6
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30">
              <Package className="w-3.5 h-3.5 inline mr-1" />
              Box {safePcBox.length}
            </span>
          </div>
        </div>

        {/* Active Swap Mode Banner (easy mobile alternative) */}
        {swapSource && (
          <div className="max-w-lg mx-auto px-4 py-2.5 bg-indigo-950/90 border border-indigo-400 rounded-xl flex items-center justify-between gap-3 text-xs text-indigo-100 font-bold shadow-lg">
            <span>
              Modo troca ativo: toque em qualquer slot da Equipe ou Box para trocar{' '}
              <strong className="capitalize text-white">
                {swapSource.source === 'team'
                  ? safeTeam[swapSource.index]?.displayName
                  : safePcBox[swapSource.index]?.displayName}
              </strong>
            </span>
            <button
              onClick={() => setSwapSource(null)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-black shrink-0"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* Inline Toast Notification */}
        {toastMsg && (
          <div className="max-w-md mx-auto p-2.5 bg-slate-900 border border-indigo-500/60 rounded-xl text-center text-indigo-200 text-xs font-bold shadow-xl">
            {toastMsg}
          </div>
        )}

        {/* Side-by-Side Team (left) & PC Box (right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT: Equipe (5 cols) */}
          <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-xs font-black text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4" /> Equipe Ativa ({safeTeam.length}/6)
              </h2>
              <span className="text-[10px] text-slate-400">Slot 1 = Líder</span>
            </div>

            {Array.from({ length: 6 }).map((_, slotIdx) => {
              const pkmn = safeTeam[slotIdx];
              const isDropTarget = dropHover?.area === 'team' && dropHover.index === slotIdx;
              const isDraggingThis = dragging?.source === 'team' && dragging.index === slotIdx;
              const isSwapOrigin = swapSource?.source === 'team' && swapSource.index === slotIdx;

              if (!pkmn) {
                return (
                  <div
                    key={`empty_team_${slotIdx}`}
                    data-drop-team={slotIdx}
                    onClick={() => {
                      if (swapSource) {
                        performTransfer(swapSource, { area: 'team', index: slotIdx });
                        setSwapSource(null);
                      }
                    }}
                    className={`h-[68px] rounded-2xl border-2 border-dashed flex items-center justify-center text-xs font-bold transition-all ${
                      isDropTarget
                        ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100 scale-[1.01]'
                        : swapSource?.source === 'box'
                        ? 'border-indigo-400/70 bg-indigo-500/10 text-indigo-200 cursor-pointer'
                        : 'border-slate-800 bg-slate-950/50 text-slate-600'
                    }`}
                  >
                    {isDropTarget
                      ? 'Solte para adicionar à equipe!'
                      : swapSource?.source === 'box'
                      ? 'Toque aqui para adicionar à equipe'
                      : `Slot ${slotIdx + 1} vazio`}
                  </div>
                );
              }

              const isSelected = selectedSource === 'team' && selectedTeamIndex === slotIdx;
              const isLead = slotIdx === 0;
              const heldItemData = pkmn.heldItem ? ITEMS_DATABASE[pkmn.heldItem] : null;

              return (
                <div
                  key={`${pkmn.instanceId || 'team'}_${slotIdx}`}
                  data-drop-team={slotIdx}
                  onPointerDown={(e) => beginPointerDrag(e, { source: 'team', index: slotIdx, pokemon: pkmn }, false)}
                  onClick={() => handleSlotClick('team', slotIdx)}
                  className={`p-2.5 rounded-2xl border flex items-center justify-between cursor-grab active:cursor-grabbing transition-all ${
                    isDropTarget
                      ? 'bg-indigo-600/25 border-indigo-400 ring-2 ring-indigo-400/60 scale-[1.02]'
                      : isSwapOrigin
                      ? 'bg-indigo-500/25 border-indigo-400 ring-2 ring-indigo-400/60'
                      : isSelected
                      ? 'bg-slate-800 border-indigo-500 ring-2 ring-indigo-500/30 shadow-lg'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                  } ${isDraggingThis ? 'opacity-35 scale-95' : ''}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        beginPointerDrag(e, { source: 'team', index: slotIdx, pokemon: pkmn }, true);
                      }}
                      className="p-1.5 -ml-1 rounded-lg text-slate-500 hover:text-indigo-300 active:bg-slate-800 shrink-0 touch-none"
                      title="Segure aqui para arrastar"
                    >
                      <GripVertical className="w-4 h-4" />
                    </div>
                    <div className="relative flex items-center justify-center w-11 h-11 shrink-0">
                      <img
                        src={getPokemonDisplaySprite(pkmn, 'front', spriteStyle)}
                        alt={pkmn.displayName}
                        data-pokemon-sprite="true"
                        draggable={false}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const target = e.currentTarget as HTMLImageElement;
                          const fb = getPokemonFallbackSprite(pkmn, 'front', spriteStyle);
                          if (fb && target.src !== fb) target.src = fb;
                        }}
                        style={getPokemonSpriteStyle(pkmn)}
                        className="w-11 h-11 object-contain relative z-10 pointer-events-none"
                      />
                      {shouldShowSurfboardOverlay(pkmn, spriteStyle) && (
                        <SurfboardUnderlay className="w-11 h-3 absolute bottom-0 z-0" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-xs sm:text-sm text-white capitalize truncate">
                          {pkmn.displayName}
                        </span>
                        <RarityBadge
                          pokedexId={pkmn.pokedexId}
                          isRestricted={pkmn.isRestricted}
                          isPseudoLegendary={pkmn.isPseudoLegendary}
                          isMythical={pkmn.isMythical}
                          isUltraBeast={pkmn.isUltraBeast}
                          isParadox={pkmn.isParadox}
                          isShiny={pkmn.isShiny}
                          size="sm"
                        />
                        {isLead && (
                          <span className="text-[9px] bg-emerald-500/20 text-emerald-400 font-bold px-1.5 py-0.5 rounded border border-emerald-500/30">
                            LÍDER
                          </span>
                        )}
                        {pkmn.evolution?.minLevel && pkmn.level >= pkmn.evolution.minLevel && (
                          <span className="text-[9px] bg-amber-500/20 text-amber-300 font-black px-1.5 py-0.5 rounded border border-amber-400/40 flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5" /> Evoluir
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5 flex-wrap">
                        <span>
                          Nv.{pkmn.level} • {pkmn.currentHp}/{pkmn.maxHp} HP
                        </span>
                        {heldItemData && (
                          <span className="text-[9px] bg-amber-950/70 text-amber-300 border border-amber-700/40 px-1 rounded font-sans">
                            {heldItemData.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1 shrink-0"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setSwapSource((prev) =>
                          prev?.source === 'team' && prev.index === slotIdx
                            ? null
                            : { source: 'team', index: slotIdx }
                        );
                      }}
                      title="Selecionar para trocar"
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                        isSwapOrigin
                          ? 'bg-indigo-500 text-white border-indigo-300'
                          : 'bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border-indigo-500/30'
                      }`}
                    >
                      Trocar
                    </button>
                    <button
                      onClick={() => handleDepositToBox(slotIdx)}
                      title="Enviar para a PC Box"
                      className="px-2 py-1 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 rounded-lg text-[10px] font-bold border border-amber-500/30"
                    >
                      Box
                    </button>
                    <div className="flex flex-col gap-0.5">
                      <button
                        onClick={() => handleSwapOrder(slotIdx, 'up')}
                        disabled={slotIdx === 0}
                        className="p-0.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleSwapOrder(slotIdx, 'down')}
                        disabled={slotIdx === safeTeam.length - 1}
                        className="p-0.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* RIGHT: PC Box (7 cols) */}
          <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {[0, 1, 2, 3, 4].map((boxNum) => (
                  <button
                    key={boxNum}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedBoxIndex(boxNum);
                      setSelectedBoxPkmnIndex(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                      selectedBoxIndex === boxNum
                        ? 'bg-amber-500 text-slate-950 font-black shadow'
                        : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    Caixa {boxNum + 1}
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-bold text-amber-400">
                Total na Box: {safePcBox.length}
              </span>
            </div>

            <div
              data-drop-box-empty="true"
              className={`grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-[410px] overflow-y-auto p-2 rounded-xl border transition-all ${
                dropHover?.area === 'box' && dropHover.index === undefined
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-slate-800/80 bg-slate-950/60'
              }`}
            >
              {currentBoxPokemon.map((pkmn, idx) => {
                const realIndex = boxPageStart + idx;
                const isSelected = selectedSource === 'box' && selectedBoxPkmnIndex === realIndex;
                const isDropTarget = dropHover?.area === 'box' && dropHover.index === realIndex;
                const isDraggingThis = dragging?.source === 'box' && dragging.index === realIndex;
                const isSwapOrigin = swapSource?.source === 'box' && swapSource.index === realIndex;

                return (
                  <div
                    key={`${pkmn.instanceId || 'box'}_${realIndex}`}
                    data-drop-box={realIndex}
                    onPointerDown={(e) => beginPointerDrag(e, { source: 'box', index: realIndex, pokemon: pkmn }, false)}
                    onClick={() => handleSlotClick('box', realIndex)}
                    className={`p-2 rounded-xl border flex flex-col items-center justify-center cursor-grab active:cursor-grabbing transition-all relative ${
                      isDropTarget
                        ? 'bg-amber-500/25 border-amber-400 ring-2 ring-amber-400/60 scale-105'
                        : isSwapOrigin
                        ? 'bg-indigo-500/25 border-indigo-400 ring-2 ring-indigo-400/60'
                        : isSelected
                        ? 'bg-amber-500/20 border-amber-500 ring-2 ring-amber-500/30'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    } ${isDraggingThis ? 'opacity-35 scale-95' : ''}`}
                  >
                    <div className="relative flex items-center justify-center w-10 h-10">
                      <img
                        src={getPokemonDisplaySprite(pkmn, 'front', spriteStyle)}
                        alt={pkmn.displayName}
                        draggable={false}
                        data-pokemon-sprite="true"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const target = e.currentTarget as HTMLImageElement;
                          const fb = getPokemonFallbackSprite(pkmn, 'front', spriteStyle);
                          if (fb && target.src !== fb) target.src = fb;
                        }}
                        style={getPokemonSpriteStyle(pkmn)}
                        className="w-10 h-10 object-contain relative z-10 pointer-events-none"
                      />
                      {shouldShowSurfboardOverlay(pkmn, spriteStyle) && (
                        <SurfboardUnderlay className="w-10 h-2.5 absolute bottom-0 z-0" />
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-white truncate w-full text-center capitalize">
                      {pkmn.displayName}
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono">Nv.{pkmn.level}</span>
                    {pkmn.evolution?.minLevel && pkmn.level >= pkmn.evolution.minLevel && (
                      <span
                        title="Pronto para evoluir!"
                        className="absolute top-1 right-1 w-4 h-4 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow"
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                );
              })}

              {Array.from({ length: Math.max(0, 30 - currentBoxPokemon.length) }).map((_, i) => {
                const emptyIdx = boxPageStart + currentBoxPokemon.length + i;
                return (
                  <div
                    key={`empty_box_${i}`}
                    data-drop-box-empty="true"
                    onClick={() => {
                      if (swapSource) {
                        performTransfer(swapSource, { area: 'box' });
                        setSwapSource(null);
                      }
                    }}
                    className={`border border-dashed rounded-xl h-[82px] flex items-center justify-center text-[9px] transition-all ${
                      dropHover?.area === 'box' && dropHover.index === emptyIdx
                        ? 'border-amber-400 bg-amber-500/15 text-amber-300 font-bold'
                        : swapSource?.source === 'team'
                        ? 'border-amber-500/40 text-amber-300/80 cursor-pointer'
                        : 'border-slate-800/70 text-slate-700'
                    }`}
                  >
                    {swapSource?.source === 'team' ? 'Mover' : 'Vazio'}
                  </div>
                );
              })}
            </div>

            {selectedSource === 'box' && selectedBoxPkmnIndex !== null && safePcBox[selectedBoxPkmnIndex] && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-400">
                  Selecionado:{' '}
                  <strong className="text-white capitalize">
                    {safePcBox[selectedBoxPkmnIndex].displayName}
                  </strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setSwapSource({ source: 'box', index: selectedBoxPkmnIndex });
                    }}
                    className="px-3 py-1.5 bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 font-bold text-xs rounded-xl transition-all"
                  >
                    Trocar com...
                  </button>
                  <button
                    onClick={() => handleWithdrawToTeam(selectedBoxPkmnIndex)}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" /> Trazer para a Equipe
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM: Selected Pokémon Details Bar */}
        {selectedPokemon && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* Sprite & Identity */}
              <div className="md:col-span-4 flex items-center gap-4">
                <div className="w-24 h-24 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center shrink-0 relative">
                  <img
                    src={getPokemonDisplaySprite(selectedPokemon, 'artwork', spriteStyle)}
                    alt={selectedPokemon.displayName}
                    data-pokemon-sprite="true"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      const fallback = getPokemonFallbackSprite(selectedPokemon, 'artwork', spriteStyle);
                      if (fallback && target.src !== fallback) {
                        target.src = fallback;
                      }
                    }}
                    style={getPokemonSpriteStyle(selectedPokemon)}
                    className={`w-20 h-20 object-contain relative z-10 ${shouldShowSurfboardOverlay(selectedPokemon, spriteStyle) ? '-mb-2' : ''}`}
                  />
                  {shouldShowSurfboardOverlay(selectedPokemon, spriteStyle) && (
                    <SurfboardUnderlay className="w-20 h-5 absolute bottom-1 z-0" />
                  )}
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono text-slate-400">
                    #{String(selectedPokemon.pokedexId).padStart(3, '0')} •{' '}
                    {selectedSource === 'team' ? 'Na Equipe' : 'Na Box'}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-lg font-black text-white capitalize truncate">
                      {selectedPokemon.displayName}
                    </h3>
                    <RarityBadge
                      pokedexId={selectedPokemon.pokedexId}
                      isRestricted={selectedPokemon.isRestricted}
                      isPseudoLegendary={selectedPokemon.isPseudoLegendary}
                      isMythical={selectedPokemon.isMythical}
                      isUltraBeast={selectedPokemon.isUltraBeast}
                      isParadox={selectedPokemon.isParadox}
                      isShiny={selectedPokemon.isShiny}
                      size="sm"
                    />
                  </div>
                  <div className="flex gap-1 mt-1 flex-wrap">
                    {selectedPokemon.types.map((t) => (
                      <span
                        key={t}
                        className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${TYPE_COLORS[t].bg} ${TYPE_COLORS[t].text}`}
                      >
                        {TYPE_NAMES_PT[t]}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Habilidade:{' '}
                    <span className="text-white font-semibold capitalize">{selectedPokemon.ability}</span>
                  </div>
                  {(() => {
                    const matchingMega =
                      selectedPokemon.heldItem
                        ? Object.values(MEGA_EVOLUTIONS).find(
                            (m) =>
                              m.baseSpeciesId === selectedPokemon.pokedexId &&
                              m.requiredMegaStone === selectedPokemon.heldItem
                          )
                        : null;
                    if (!matchingMega) return null;
                    const isMegaForm = Boolean(selectedPokemon.preferMegaForm);
                    const updateForm = (nextPreferMega: boolean) => {
                      soundEngine.playClick();
                      if (selectedSource === 'team') {
                        const nextTeam = safeTeam.map((p, idx) =>
                          idx === selectedTeamIndex ? { ...p, preferMegaForm: nextPreferMega } : p
                        );
                        onUpdateTeamAndBox(nextTeam, safePcBox);
                      } else if (selectedBoxPkmnIndex !== null) {
                        const nextBox = safePcBox.map((p, idx) =>
                          idx === selectedBoxPkmnIndex ? { ...p, preferMegaForm: nextPreferMega } : p
                        );
                        onUpdateTeamAndBox(safeTeam, nextBox);
                      }
                      showToast(
                        nextPreferMega
                          ? `⚡ ${selectedPokemon.displayName} agora fica na forma ${matchingMega.name} e já entra Mega em batalha!`
                          : `${selectedPokemon.displayName} voltou para a forma Normal (ativar Mega na batalha).`
                      );
                    };
                    return (
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <span className="text-[10px] font-bold text-pink-300 flex items-center gap-1">
                          <Zap className="w-3 h-3" /> Forma:
                        </span>
                        <button
                          type="button"
                          onClick={() => updateForm(false)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all ${
                            !isMegaForm
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-slate-950 text-slate-400 border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          Normal
                        </button>
                        <button
                          type="button"
                          onClick={() => updateForm(true)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-black border transition-all ${
                            isMegaForm
                              ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white border-pink-300 shadow shadow-pink-500/30'
                              : 'bg-slate-950 text-pink-300 border-pink-500/40 hover:bg-slate-800'
                          }`}
                        >
                          Mega
                        </button>
                      </div>
                    );
                  })()}
                  {onManualEvolve &&
                    selectedPokemon.evolution?.minLevel &&
                    selectedPokemon.level >= selectedPokemon.evolution.minLevel && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          const targetIdx =
                            selectedSource === 'team' ? selectedTeamIndex : selectedBoxPkmnIndex ?? 0;
                          onManualEvolve(selectedSource, targetIdx);
                        }}
                        className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-950/40 transition-all active:scale-95"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Evoluir Agora!
                      </button>
                    )}
                </div>
              </div>

              {/* Stats */}
              <div className="md:col-span-4 grid grid-cols-3 gap-1.5 text-center font-mono text-xs">
                <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <span className="text-red-400 text-[9px] block font-sans">HP</span>
                  <span className="font-bold text-white">{selectedPokemon.maxHp}</span>
                </div>
                <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <span className="text-amber-400 text-[9px] block font-sans">ATK</span>
                  <span className="font-bold text-white">{selectedPokemon.calculatedStats.atk}</span>
                </div>
                <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <span className="text-blue-400 text-[9px] block font-sans">DEF</span>
                  <span className="font-bold text-white">{selectedPokemon.calculatedStats.def}</span>
                </div>
                <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <span className="text-purple-400 text-[9px] block font-sans">SP.ATK</span>
                  <span className="font-bold text-white">{selectedPokemon.calculatedStats.spAtk}</span>
                </div>
                <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <span className="text-indigo-400 text-[9px] block font-sans">SP.DEF</span>
                  <span className="font-bold text-white">{selectedPokemon.calculatedStats.spDef}</span>
                </div>
                <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <span className="text-pink-400 text-[9px] block font-sans">VEL</span>
                  <span className="font-bold text-white">{selectedPokemon.calculatedStats.spd}</span>
                </div>
              </div>

              {/* Moves */}
              <div className="md:col-span-4 grid grid-cols-2 gap-1.5">
                {selectedPokemon.moves.map((mInst, mIdx) => {
                  const moveData = getMove(mInst.moveId);
                  return (
                    <div
                      key={`${mInst.moveId}_${mIdx}`}
                      className="bg-slate-950 p-2 rounded-xl border border-slate-800 flex justify-between items-center gap-1"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[11px] text-white capitalize truncate">
                          {moveData.name}
                        </div>
                        <div className="text-[9px] text-slate-400 font-mono">
                          Pwr: {moveData.power || '—'}
                        </div>
                      </div>
                      <span
                        className={`text-[8px] px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${TYPE_COLORS[moveData.type].bg} ${TYPE_COLORS[moveData.type].text}`}
                      >
                        {TYPE_NAMES_PT[moveData.type]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
