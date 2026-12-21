import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Backpack, Sparkles, GripVertical } from 'lucide-react';
import { PokemonInstance, Item } from '../types/pokemon';
import { ITEMS_DATABASE } from '../data/itemsData';
import { getMove } from '../data/movesData';
import { STARTERS_AND_POKEMON_DATABASE } from '../data/startersAndPokemon';
import { calculateStat } from '../utils/pokemonCalc';
import { getLevelUpMovesForRange } from '../utils/apiFetcher';
import { soundEngine } from '../utils/soundEngine';
import { useSpriteStyle, getPokemonDisplaySprite, getPokemonFallbackSprite, shouldShowSurfboardOverlay } from '../utils/spriteStyle';
import { SurfboardUnderlay } from './SurfboardUnderlay';

interface BagViewProps {
  playerTeam: PokemonInstance[];
  userInventory: Record<string, number>;
  activeIncense?: string | null;
  incenseTimers?: Record<string, number>;
  onUpdateTeam: (team: PokemonInstance[]) => void;
  onUpdateInventory: (inventory: Record<string, number>) => void;
  onToggleIncense?: (incenseId: string) => void;
  onBack: () => void;
}

export const BagView: React.FC<BagViewProps> = ({
  playerTeam,
  userInventory,
  activeIncense,
  incenseTimers = {},
  onUpdateTeam,
  onUpdateInventory,
  onToggleIncense,
  onBack,
}) => {
  const { spriteStyle } = useSpriteStyle();
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [selectedPokemonIndex, setSelectedPokemonIndex] = useState<number | null>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredPkmnIndex, setHoveredPkmnIndex] = useState<number | null>(null);

  const dragRef = useRef<{
    active: boolean;
    itemId: string | null;
    startX: number;
    startY: number;
    timer: ReturnType<typeof setTimeout> | null;
    pointerType: string;
  }>({
    active: false,
    itemId: null,
    startX: 0,
    startY: 0,
    timer: null,
    pointerType: 'mouse',
  });
  const justDraggedAtRef = useRef<number>(0);
  const handleUseRef = useRef<(item: Item, pkmnIndex: number) => void>(() => {});
  const invRef = useRef(userInventory);
  invRef.current = userInventory;

  const ownedItems = Object.entries(ITEMS_DATABASE)
    .map(([id, item]) => {
      const count = userInventory[id] || 0;
      const remTimer = incenseTimers[id] || 0;
      const isIncenseWithTime = item.category === 'incense' && (remTimer > 0 || activeIncense === id);
      return { item, count, isIncenseWithTime };
    })
    .filter(({ count, isIncenseWithTime }) => count > 0 || isIncenseWithTime);

  const handleUseItemOnPokemon = (item: Item, pkmnIndex: number) => {
    const updatedTeam = [...playerTeam];
    const target = { ...updatedTeam[pkmnIndex] };

    // Handle Medicine / Potions
    if (item.category === 'medicine') {
      if (item.isRevive) {
        if (target.currentHp > 0) {
          showToast(`${target.displayName} não está desmaiado!`);
          return;
        }
        const healHp = Math.floor((target.maxHp * (item.healAmount || 50)) / 100);
        target.currentHp = healHp;
        soundEngine.playCatchSuccess();
        showToast(`${target.displayName} foi revivido com ${healHp} HP!`);
      } else {
        if (target.currentHp <= 0) {
          showToast(`${target.displayName} está desmaiado! Use um Reviver.`);
          return;
        }
        if (item.healAmount) {
          if (target.currentHp >= target.maxHp) {
            showToast(`O HP de ${target.displayName} já está cheio!`);
            return;
          }
          target.currentHp = Math.min(target.maxHp, target.currentHp + item.healAmount);
          soundEngine.playCatchSuccess();
          showToast(`HP de ${target.displayName} foi restaurado!`);
        }
        if (item.cureStatus) {
          target.status = 'none';
          soundEngine.playCatchSuccess();
          showToast(`O status de ${target.displayName} foi curado!`);
        }
      }
    }

    // Handle Rare Candy
    if (item.category === 'candy') {
      const prevLevel = target.level;
      target.level += 1;
      const newMaxHp = calculateStat(target.baseStats.hp, target.level, true);
      target.maxHp = newMaxHp;
      target.currentHp = target.maxHp;
      target.calculatedStats = {
        hp: newMaxHp,
        atk: calculateStat(target.baseStats.atk, target.level),
        def: calculateStat(target.baseStats.def, target.level),
        spAtk: calculateStat(target.baseStats.spAtk, target.level),
        spDef: calculateStat(target.baseStats.spDef, target.level),
        spd: calculateStat(target.baseStats.spd, target.level),
      };
      target.exp = Math.pow(target.level, 3);
      target.expToNext = Math.pow(target.level + 1, 3);

      // Update immediately + consume candy, then faithfully check canonical moves
      updatedTeam[pkmnIndex] = target;
      onUpdateTeam(updatedTeam);
      const newInv = { ...userInventory, [item.id]: userInventory[item.id] - 1 };
      onUpdateInventory(newInv);

      soundEngine.playLevelUp();
      showToast(`✨ ${target.displayName} subiu para o NÍVEL ${target.level}!`);

      getLevelUpMovesForRange(target.pokedexId, prevLevel, target.level)
        .then((learned) => {
          if (!learned || learned.length === 0) return;
          const nextTeam = [...updatedTeam];
          const cur = { ...nextTeam[pkmnIndex], moves: [...nextTeam[pkmnIndex].moves] };
          const newlyLearnedNames: string[] = [];
          for (const nm of learned) {
            if (!cur.moves.some((m) => m.moveId === nm.moveId)) {
              const newMoveData = getMove(nm.moveId);
              if (cur.moves.length < 4) {
                cur.moves.push({ moveId: nm.moveId, pp: newMoveData.pp, maxPp: newMoveData.maxPp });
              } else {
                cur.moves = [...cur.moves.slice(1), { moveId: nm.moveId, pp: newMoveData.pp, maxPp: newMoveData.maxPp }];
              }
              newlyLearnedNames.push(newMoveData.name);
            }
          }
          if (newlyLearnedNames.length > 0) {
            nextTeam[pkmnIndex] = cur;
            onUpdateTeam(nextTeam);
            showToast(`⚡ ${cur.displayName} aprendeu ${newlyLearnedNames.join(', ')}!`);
          }
        })
        .catch(() => {});
      return;
    }

    // Handle TMs (Teach move)
    if (item.category === 'tm' && item.tmMoveId) {
      const moveData = getMove(item.tmMoveId);
      const alreadyHasMove = target.moves.some((m) => m.moveId === item.tmMoveId);

      if (alreadyHasMove) {
        showToast(`${target.displayName} já conhece o golpe ${moveData.name}!`);
        return;
      }

      if (target.moves.length < 4) {
        target.moves.push({ moveId: item.tmMoveId, pp: moveData.pp, maxPp: moveData.maxPp });
        soundEngine.playCatchSuccess();
        showToast(`${target.displayName} aprendeu ${moveData.name}!`);
      } else {
        // Replace first move for simplicity or prompt
        target.moves[0] = { moveId: item.tmMoveId, pp: moveData.pp, maxPp: moveData.maxPp };
        soundEngine.playCatchSuccess();
        showToast(`${target.displayName} aprendeu ${moveData.name}!`);
      }
    }

    // Handle Mega Stone Equip
    if (item.category === 'mega_stone') {
      if (item.megaStoneForSpeciesId && target.pokedexId !== item.megaStoneForSpeciesId) {
        soundEngine.playHit('notVery');
        showToast(`⚠️ Esta Mega Stone é incompatível com ${target.displayName}!`);
        return;
      }
      const prevHeld = target.heldItem;
      const newInv = { ...userInventory, [item.id]: (userInventory[item.id] || 1) - 1 };
      if (prevHeld) {
        newInv[prevHeld] = (newInv[prevHeld] || 0) + 1;
      }
      target.heldItem = item.id;
      target.preferMegaForm = false;
      updatedTeam[pkmnIndex] = target;
      onUpdateTeam(updatedTeam);
      onUpdateInventory(newInv);
      soundEngine.playLevelUp();
      showToast(`⚡ ${target.displayName} agora está segurando ${item.name}! Pronto para Mega Evoluir em combate!`);
      return;
    }

    // Handle Competitive Battle Held Items (Leftovers, Life Orb, Focus Sash, Choice Band/Specs/Scarf)
    if (item.category === 'battle') {
      const prevHeld = target.heldItem;
      const newInv = { ...userInventory, [item.id]: (userInventory[item.id] || 1) - 1 };
      if (prevHeld) {
        newInv[prevHeld] = (newInv[prevHeld] || 0) + 1;
      }
      target.heldItem = item.id;
      target.preferMegaForm = false;
      updatedTeam[pkmnIndex] = target;
      onUpdateTeam(updatedTeam);
      onUpdateInventory(newInv);
      soundEngine.playCatchSuccess();
      showToast(`🛡️ ${target.displayName} agora está segurando ${item.name}!`);
      return;
    }

    // Update state
    updatedTeam[pkmnIndex] = target;
    onUpdateTeam(updatedTeam);

    // Consume inventory item
    const newInv = { ...userInventory, [item.id]: userInventory[item.id] - 1 };
    onUpdateInventory(newInv);
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  handleUseRef.current = handleUseItemOnPokemon;

  const findTargetPokemonIdx = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    if (!el) return null;
    const card = el.closest('[data-bag-drop-pkmn]') as HTMLElement | null;
    if (!card) return null;
    const idx = Number(card.getAttribute('data-bag-drop-pkmn'));
    return Number.isNaN(idx) ? null : idx;
  };

  const clearDragTimer = () => {
    if (dragRef.current.timer) {
      clearTimeout(dragRef.current.timer);
      dragRef.current.timer = null;
    }
  };

  const activateItemDrag = (itemId: string, x: number, y: number) => {
    clearDragTimer();
    const meta = ITEMS_DATABASE[itemId];
    if (!meta || meta.category === 'incense') return;
    dragRef.current.active = true;
    dragRef.current.itemId = itemId;
    setSelectedItem(meta);
    setDraggedItemId(itemId);
    setDragPos({ x, y });
    setHoveredPkmnIndex(findTargetPokemonIdx(x, y));
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // ignore unsupported vibration
      }
    }
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const state = dragRef.current;
      if (!state.itemId) return;

      const dist = Math.hypot(e.clientX - state.startX, e.clientY - state.startY);
      if (!state.active) {
        if (state.pointerType === 'mouse' && dist >= 6) {
          activateItemDrag(state.itemId, e.clientX, e.clientY);
        } else if (state.pointerType !== 'mouse' && dist >= 10) {
          // User is scrolling vertically on touch
          clearDragTimer();
          state.itemId = null;
        }
        return;
      }

      setDragPos({ x: e.clientX, y: e.clientY });
      setHoveredPkmnIndex(findTargetPokemonIdx(e.clientX, e.clientY));
    };

    const onTouchMove = (e: TouchEvent) => {
      if (dragRef.current.active) {
        e.preventDefault();
      }
    };

    const finishDrag = (e: PointerEvent) => {
      const state = dragRef.current;
      clearDragTimer();
      if (state.active && state.itemId) {
        const targetIdx = findTargetPokemonIdx(e.clientX, e.clientY);
        if (targetIdx !== null) {
          const item = ITEMS_DATABASE[state.itemId];
          if (item && item.category !== 'incense') {
            if ((invRef.current[state.itemId] || 0) <= 0) {
              setToastMsg('Você não possui mais deste item!');
              setTimeout(() => setToastMsg(null), 2500);
            } else {
              handleUseRef.current(item, targetIdx);
            }
          }
        }
        justDraggedAtRef.current = Date.now();
      }
      state.active = false;
      state.itemId = null;
      setDraggedItemId(null);
      setHoveredPkmnIndex(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    window.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      clearDragTimer();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  const beginItemPointerDrag = (e: React.PointerEvent, item: Item, immediateTouch = false) => {
    if (item.category === 'incense') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearDragTimer();
    dragRef.current = {
      active: false,
      itemId: item.id,
      startX: e.clientX,
      startY: e.clientY,
      timer: null,
      pointerType: e.pointerType,
    };

    if (immediateTouch && e.pointerType !== 'mouse') {
      activateItemDrag(item.id, e.clientX, e.clientY);
    } else if (e.pointerType !== 'mouse') {
      const cx = e.clientX;
      const cy = e.clientY;
      dragRef.current.timer = setTimeout(() => {
        if (dragRef.current.itemId === item.id && !dragRef.current.active) {
          activateItemDrag(item.id, cx, cy);
        }
      }, 170);
    }
  };

  const draggedMeta = draggedItemId ? ITEMS_DATABASE[draggedItemId] : null;

  return (
    <div className="h-[100dvh] bg-slate-950 text-slate-100 p-2.5 sm:p-6 flex flex-col overflow-hidden select-none">
      {/* Floating Ghost Preview during Touch/Mouse Drag */}
      {draggedMeta && (
        <div
          className="fixed z-[90] pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-900/95 border-2 border-teal-400 shadow-2xl shadow-teal-950/80"
          style={{ left: dragPos.x, top: dragPos.y }}
        >
          <img
            src={draggedMeta.sprite}
            alt={draggedMeta.name}
            referrerPolicy="no-referrer"
            className="w-8 h-8 object-contain"
          />
          <span className="text-xs font-black text-white capitalize">{draggedMeta.name}</span>
        </div>
      )}
      
      {/* Top Bar */}
      <div className="flex justify-between items-center mb-3 sm:mb-5 shrink-0">
        <button
          onClick={() => {
            soundEngine.playClick();
            onBack();
          }}
          className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-800 text-xs font-bold transition-all active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" /> <span className="hidden sm:inline">Menu Principal</span><span className="sm:hidden">Voltar</span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-900 border border-slate-800 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-teal-400 font-bold text-[11px] sm:text-xs">
          <Backpack className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> MOCHILA
        </div>
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="max-w-md mx-auto mb-2 p-2.5 bg-slate-900 border border-teal-500/50 rounded-xl text-center text-teal-300 text-xs font-bold animate-bounce shadow-xl shrink-0">
          {toastMsg}
        </div>
      )}

      {/* Side-by-side grid even on mobile! */}
      <div className="grid grid-cols-12 gap-2 sm:gap-6 max-w-6xl w-full mx-auto flex-1 min-h-0 overflow-hidden">
        
        {/* Item List (left: 6 cols mobile, 7 cols desktop) */}
        <div className="col-span-6 md:col-span-7 flex flex-col min-h-0 overflow-hidden">
          <div className="flex items-center justify-between gap-1 mb-1.5 shrink-0">
            <div className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate">
              Itens ({ownedItems.length})
            </div>
            <span className="hidden sm:inline text-[11px] text-teal-400/90 font-semibold">
              Arraste até um Pokémon ou clique
            </span>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain pr-1 custom-scrollbar min-h-0">
            {ownedItems.length === 0 ? (
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 sm:p-8 text-center text-slate-500 text-xs">
                Sua mochila está vazia. Visite a Loja!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 sm:gap-2.5 pb-4">
                {ownedItems.map(({ item, count, isIncenseWithTime }) => {
                  const isSelected = selectedItem?.id === item.id;
                  const isActive = activeIncense === item.id;
                  const isDraggable = item.category !== 'incense';
                  const isDragging = draggedItemId === item.id;
                  const remSec = incenseTimers[item.id] ?? 1800;
                  const mins = Math.floor(remSec / 60);
                  const secs = remSec % 60;
                  const timeFormatted = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

                  return (
                    <button
                      key={item.id}
                      onPointerDown={(e) => beginItemPointerDrag(e, item, false)}
                      onClick={() => {
                        if (Date.now() - justDraggedAtRef.current < 220) return;
                        soundEngine.playClick();
                        setSelectedItem(item);
                      }}
                      className={`p-2 sm:p-3 rounded-xl border text-left flex items-center justify-between gap-1 transition-all ${
                        isDraggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                      } ${
                        isSelected
                          ? 'bg-slate-800 border-teal-500 ring-2 ring-teal-500/30'
                          : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                      } ${isDragging ? 'opacity-40 scale-95' : ''}`}
                    >
                      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        {isDraggable && (
                          <div
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              beginItemPointerDrag(e, item, true);
                            }}
                            className="p-0.5 -ml-0.5 sm:p-1 sm:-ml-1 rounded-md text-slate-500 hover:text-teal-300 shrink-0 touch-none"
                            title="Segure aqui para arrastar"
                          >
                            <GripVertical className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          </div>
                        )}
                        <img
                          src={item.sprite}
                          alt={item.name}
                          draggable={false}
                          referrerPolicy="no-referrer"
                          className="w-6 h-6 sm:w-8 sm:h-8 object-contain shrink-0 pointer-events-none"
                        />
                        <div className="min-w-0">
                          <h4 className="font-bold text-[10px] sm:text-xs text-white capitalize leading-tight truncate">{item.name}</h4>
                          <p className="hidden sm:block text-[10px] text-slate-400 line-clamp-1">{item.description}</p>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-[9px] sm:text-xs text-teal-400 bg-slate-950 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg border border-slate-800 shrink-0">
                        {isActive
                          ? timeFormatted
                          : isIncenseWithTime
                          ? `Pausa`
                          : `x${count}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Target Pokemon Selector Panel (right: 6 cols mobile, 5 cols desktop) */}
        <div className="col-span-6 md:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-2 sm:p-4 flex flex-col min-h-0 overflow-hidden">
          <div className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 sm:mb-3 shrink-0 truncate">
            Equipe ({playerTeam.length})
          </div>

          {selectedItem ? (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2 sm:p-3 mb-2 sm:mb-3 space-y-2 shrink-0">
              <div className="flex items-center gap-2">
                <img src={selectedItem.sprite} alt={selectedItem.name} className="w-7 h-7 sm:w-10 sm:h-10 object-contain shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-bold text-[10px] sm:text-xs text-white capitalize truncate">{selectedItem.name}</h3>
                  <p className="text-[9px] sm:text-[10px] text-slate-400 line-clamp-2 leading-tight">{selectedItem.description}</p>
                </div>
              </div>

              {selectedItem.category === 'incense' && (() => {
                const isActive = activeIncense === selectedItem.id;
                const remSec = incenseTimers[selectedItem.id] ?? 1800;
                const mins = Math.floor(remSec / 60);
                const secs = remSec % 60;
                const timeFormatted = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

                return (
                  <div className="space-y-1.5">
                    <button
                      onClick={() => {
                        if (onToggleIncense) {
                          soundEngine.playCatchSuccess();
                          onToggleIncense(selectedItem.id);
                        }
                      }}
                      className={`w-full py-2 rounded-xl text-[10px] sm:text-xs font-bold transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 ${
                        isActive
                          ? 'bg-amber-600 hover:bg-amber-500 text-white border border-amber-400 shadow-amber-950/50'
                          : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-950/50'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {isActive
                          ? `Pausar (${timeFormatted})`
                          : remSec < 1800
                          ? `Retomar (${timeFormatted})`
                          : `Ativar (30:00)`}
                      </span>
                    </button>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="p-2 bg-slate-950 rounded-xl text-[10px] sm:text-xs text-slate-500 mb-2 text-center shrink-0">
              Toque ou arraste um item.
            </div>
          )}

          {/* Party Member List (Drop Targets) */}
          <div className="flex-1 overflow-y-auto overscroll-contain space-y-1.5 sm:space-y-2 pr-0.5 custom-scrollbar min-h-0 pb-2">
            {playerTeam.map((pkmn, idx) => {
              const heldItemData = pkmn.heldItem ? ITEMS_DATABASE[pkmn.heldItem] : null;
              const isDropHovered = hoveredPkmnIndex === idx && Boolean(draggedItemId);
              return (
                <div
                  key={`${pkmn.instanceId || 'pkmn'}_${idx}`}
                  data-bag-drop-pkmn={idx}
                  className={`w-full p-1.5 sm:p-2.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 transition-all border ${
                    isDropHovered
                      ? 'bg-teal-500/20 border-teal-400 ring-2 ring-teal-400/50 scale-[1.02]'
                      : draggedItemId
                      ? 'bg-slate-950 border-dashed border-teal-500/50'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                    <div className="relative flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 shrink-0">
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
                        className="w-8 h-8 sm:w-10 sm:h-10 object-contain relative z-10"
                      />
                      {shouldShowSurfboardOverlay(pkmn, spriteStyle) && (
                        <SurfboardUnderlay className="w-8 sm:w-10 h-2.5 absolute bottom-0 z-0" />
                      )}
                    </div>
                    <div className="text-left min-w-0">
                      <div className="font-bold text-[10px] sm:text-xs text-white capitalize flex items-center gap-1 flex-wrap leading-tight">
                        <span className="truncate">{pkmn.isShiny ? `✨ ${pkmn.displayName}` : pkmn.displayName}</span>
                        {isDropHovered && (
                          <span className="text-[8px] sm:text-[9px] bg-teal-500 text-slate-950 px-1 py-0.5 rounded font-black">
                            SOLTE!
                          </span>
                        )}
                      </div>
                      <div className="text-[9px] sm:text-[10px] text-slate-400 font-mono">
                        Nv.{pkmn.level} • {pkmn.currentHp}/{pkmn.maxHp}
                      </div>
                      {heldItemData && (
                        <span className="inline-flex text-[8px] sm:text-[9px] bg-amber-950/80 text-amber-300 border border-amber-600/50 px-1 rounded font-semibold mt-0.5 max-w-full truncate">
                          🛡️ {heldItemData.name}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 justify-end">
                    {heldItemData && (
                      <button
                        type="button"
                        onClick={() => {
                          const updatedTeam = [...playerTeam];
                          const target = { ...updatedTeam[idx] };
                          const oldHeld = target.heldItem;
                          if (oldHeld) {
                            target.heldItem = undefined;
                            target.preferMegaForm = false;
                            updatedTeam[idx] = target;
                            const newInv = { ...userInventory, [oldHeld]: (userInventory[oldHeld] || 0) + 1 };
                            onUpdateTeam(updatedTeam);
                            onUpdateInventory(newInv);
                            soundEngine.playClick();
                            showToast(`Desequipou ${heldItemData.name} de ${target.displayName}.`);
                          }
                        }}
                        className="px-1.5 sm:px-2 py-1 text-[9px] sm:text-[10px] bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-lg border border-slate-700 font-bold transition-all"
                        title="Remover item segurado e devolver à mochila"
                      >
                        Tirar
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (selectedItem && selectedItem.category !== 'incense') {
                          handleUseItemOnPokemon(selectedItem, idx);
                        }
                      }}
                      disabled={!selectedItem || selectedItem.category === 'incense'}
                      className="px-2 sm:px-3 py-1 text-[10px] sm:text-xs font-bold bg-teal-600 hover:bg-teal-500 disabled:opacity-30 text-white rounded-lg transition-all active:scale-95 shadow-sm"
                    >
                      {selectedItem?.category === 'battle' || selectedItem?.category === 'mega_stone' ? 'Equipar' : 'Usar'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};
