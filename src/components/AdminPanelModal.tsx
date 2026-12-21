import React, { useState, useEffect } from 'react';
import {
  Crown,
  Sparkles,
  DollarSign,
  PlusCircle,
  X,
  Package,
  Calendar,
  Zap,
  Clock,
  Play,
  Pause,
  Trash2,
  Edit,
  TrendingUp,
  MapPin,
  CheckCircle,
  Radio,
  Globe,
  Users,
  Compass,
  Gift,
  Search,
  Flame,
} from 'lucide-react';
import { STARTERS_AND_POKEMON_DATABASE } from '../data/startersAndPokemon';
import { ITEMS_DATABASE } from '../data/itemsData';
import { createPokemonInstance } from '../utils/pokemonCalc';
import { fetchPokemonData } from '../utils/apiFetcher';
import {
  PokemonInstance,
  GameEvent,
  BiomeType,
  BroadcastEncounter,
  GameMission,
  RaidDailyConfig,
  RaidScheduleEntry,
  formatPokedexId,
} from '../types/pokemon';
import {
  UserCloudData,
  syncUserToCloud,
  addSystemLog,
  saveGameEvent,
  deleteGameEvent,
  fetchAllEvents,
  setBroadcastEncounter,
  clearBroadcastEncounter,
  subscribeToBroadcastEncounter,
  subscribeOnlineUsers,
  OnlinePresenceUser,
  subscribeMissions,
  saveMission,
  deleteMission,
  subscribeRaidConfig,
  saveRaidConfig,
  clearRaidConfig,
  cleanupTemporaryFirestoreData,
  resetAllBattlePasses,
} from '../utils/firebase';
import { soundEngine } from '../utils/soundEngine';
import { BIOMES, BIOME_ROTATION_ORDER } from '../data/environments';
import { NATIONAL_POKEDEX_INDEX } from '../data/nationalPokedex';
import { PokemonSearchPicker } from './PokemonSearchPicker';
import {
  MAX_DYNAMAX_PER_POOL,
  enforceDynamaxCapOnPool,
  getActiveExcludedSpeciesIds,
  getActiveRaidPool,
  getAllMegaStoneConfigs,
  getRaidEntrySpriteUrl,
  getRecommendedRaidStats,
  getTodayKey,
} from '../utils/raidHelpers';
import { CLASSIC_SHINY_RATE, getGigantamaxInfo } from '../data/dynamax';

interface AdminPanelModalProps {
  userCloudProfile: UserCloudData;
  onUpdateProfile: (profile: UserCloudData) => void;
  onClose: () => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  userCloudProfile,
  onUpdateProfile,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'resources' | 'events' | 'broadcast' | 'missions' | 'raids'>('resources');
  const [moneyAmount, setMoneyAmount] = useState('50000');
  const [selectedPokedexId, setSelectedPokedexId] = useState<number>(25);
  const [level, setLevel] = useState<number>(100);
  const [isShiny, setIsShiny] = useState<boolean>(true);
  const [spawnCanDynamax, setSpawnCanDynamax] = useState<boolean>(false);
  const [targetDestination, setTargetDestination] = useState<'team' | 'box'>('team');
  const [selectedItemKey, setSelectedItemKey] = useState<string>('master_ball');
  const [itemQuantity, setItemQuantity] = useState<number>(10);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);
  const [confirmDeleteMissionId, setConfirmDeleteMissionId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isCleaningDb, setIsCleaningDb] = useState(false);
  const [bpXpAmount, setBpXpAmount] = useState('1000');
  const [confirmResetAllBp, setConfirmResetAllBp] = useState(false);
  const [isResettingAllBp, setIsResettingAllBp] = useState(false);

  // Events State
  const [eventsList, setEventsList] = useState<GameEvent[]>([]);
  const [eventTabFilter, setEventTabFilter] = useState<'all' | 'active' | 'scheduled'>('all');
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  // New Event Form
  const [eventName, setEventName] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventShinyMult, setEventShinyMult] = useState(2.0);
  const [eventExpMult, setEventExpMult] = useState(2.0);
  const [eventMoneyMult, setEventMoneyMult] = useState(2.0);
  const [eventDurationHours, setEventDurationHours] = useState(24);
  const [boostedSpeciesId, setBoostedSpeciesId] = useState<number>(25); // Pikachu
  const [boostPercentage, setBoostPercentage] = useState<number>(200); // +200% = 3x chance
  const [boostedSpeciesBiomes, setBoostedSpeciesBiomes] = useState<BiomeType[]>([]);
  const [selectedBiomes, setSelectedBiomes] = useState<BiomeType[]>([]);
  const [allowRestrictedSpawns, setAllowRestrictedSpawns] = useState(false);
  const [allowInAllBiomes, setAllowInAllBiomes] = useState(false);
  const [eventActiveImmediate, setEventActiveImmediate] = useState(true);

  // Global Broadcast Next Wild Encounter State
  const [broadcastSpeciesId, setBroadcastSpeciesId] = useState<number>(25);
  const [broadcastLevel, setBroadcastLevel] = useState<number>(50);
  const [broadcastShiny, setBroadcastShiny] = useState<boolean>(true);
  const [currentBroadcast, setCurrentBroadcast] = useState<BroadcastEncounter | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<OnlinePresenceUser[]>([]);
  const [broadcastAudience, setBroadcastAudience] = useState<'all' | 'subset'>('all');
  const [broadcastTargetCount, setBroadcastTargetCount] = useState<number>(1);

  // Missions Management State
  const [missionsList, setMissionsList] = useState<GameMission[]>([]);
  const [missionTitle, setMissionTitle] = useState('');
  const [missionDesc, setMissionDesc] = useState('');
  const [missionCategory, setMissionCategory] = useState<'daily' | 'battle' | 'capture' | 'special'>('battle');
  const [missionTargetType, setMissionTargetType] = useState<'win_battles' | 'catch_pokemon' | 'super_effective'>('win_battles');
  const [missionTargetValue, setMissionTargetValue] = useState<number>(3);
  const [missionRewardType, setMissionRewardType] = useState<'battle_pass_xp' | 'ball' | 'money' | 'pokemon_encounter'>('battle_pass_xp');
  const [missionRewardAmount, setMissionRewardAmount] = useState<number>(300);
  const [missionRewardItemId, setMissionRewardItemId] = useState<string>('ultra_ball');
  const [missionRewardPokemonId, setMissionRewardPokemonId] = useState<number>(25);
  const [missionRewardPokemonLevel, setMissionRewardPokemonLevel] = useState<number>(25);

  // Raids Schedule Management State
  const [raidConfig, setRaidConfig] = useState<RaidDailyConfig | null>(null);
  const [raidMode, setRaidMode] = useState<'daily' | 'timed'>('daily');
  const [raidDurationHours, setRaidDurationHours] = useState<number>(4);
  const [raidDraftPool, setRaidDraftPool] = useState<RaidScheduleEntry[]>([]);
  const [raidSpeciesId, setRaidSpeciesId] = useState<number>(25);
  const [raidBossType, setRaidBossType] = useState<'titan' | 'dynamax'>('titan');
  const [raidBanSpeciesId, setRaidBanSpeciesId] = useState<number>(725); // Litten default example
  const [raidExcludedIds, setRaidExcludedIds] = useState<number[]>([]);
  const [raidLevel, setRaidLevel] = useState<number>(82);
  const [raidHpMult, setRaidHpMult] = useState<number>(16);
  const [raidAtkMult, setRaidAtkMult] = useState<number>(1.9);
  const [raidCooldownMin, setRaidCooldownMin] = useState<number>(15);

  useEffect(() => {
    loadEvents();
    const unsubBroadcast = subscribeToBroadcastEncounter((bc) => {
      setCurrentBroadcast(bc);
    });
    const unsubOnline = subscribeOnlineUsers((users) => {
      setOnlineUsers(users);
    });
    const unsubMissions = subscribeMissions((missions) => {
      setMissionsList(missions);
    });
    const unsubRaids = subscribeRaidConfig((cfg) => {
      setRaidConfig(cfg);
      if (cfg) {
        setRaidMode(cfg.mode);
        setRaidDraftPool(cfg.activePool || []);
        setRaidExcludedIds(getActiveExcludedSpeciesIds(cfg));
      } else {
        setRaidExcludedIds([]);
      }
    });

    return () => {
      unsubBroadcast();
      unsubOnline();
      unsubMissions();
      unsubRaids();
    };
  }, []);

  const loadEvents = async () => {
    setIsLoadingEvents(true);
    try {
      const list = await fetchAllEvents();
      setEventsList(list);
    } catch (e) {
      console.warn('Failed to load events:', e);
    } finally {
      setIsLoadingEvents(false);
    }
  };

  const handleAddMoney = async () => {
    soundEngine.playCatchSuccess();
    const add = parseInt(moneyAmount, 10) || 0;
    const updated = { ...userCloudProfile, money: userCloudProfile.money + add };
    await syncUserToCloud(updated);
    await addSystemLog('admin_action', [userCloudProfile.uid], `Admin adicionou $${add.toLocaleString()} Pokedólares.`);
    onUpdateProfile(updated);
    setMessage(`+${add.toLocaleString()} Pokedólares adicionados à sua conta!`);
  };

  const handleAddBattlePassXp = async (amountOverride?: number) => {
    const add = typeof amountOverride === 'number' ? amountOverride : parseInt(bpXpAmount, 10) || 0;
    if (add <= 0) {
      setErrorMessage('Informe um valor positivo de XP do Passe.');
      return;
    }
    setErrorMessage(null);
    soundEngine.playLevelUp();
    const nextXp = (userCloudProfile.battlePassXp || 0) + add;
    const updated: UserCloudData = { ...userCloudProfile, battlePassXp: nextXp };
    await syncUserToCloud(updated);
    onUpdateProfile(updated);
    setMessage(`+${add.toLocaleString('pt-BR')} XP adicionados ao seu Passe de Batalha! (Total: ${nextXp.toLocaleString('pt-BR')} XP)`);
  };

  const handleResetAllBattlePasses = async () => {
    setIsResettingAllBp(true);
    setErrorMessage(null);
    try {
      const { resetCount, version } = await resetAllBattlePasses();
      const updated: UserCloudData = {
        ...userCloudProfile,
        battlePassVersion: version,
        battlePassXp: 0,
        claimedBattlePassTiers: [],
        pendingBattlePassEncounters: [],
      };
      onUpdateProfile(updated);
      setConfirmResetAllBp(false);
      soundEngine.playCatchSuccess();
      setMessage(`Passe de Batalha resetado para todos! (${resetCount} conta(s) atualizada(s) agora + versão global renovada).`);
    } catch (e: any) {
      setErrorMessage(e?.message || 'Erro ao resetar o Passe de Batalha.');
    } finally {
      setIsResettingAllBp(false);
    }
  };

  const handleAddItem = async () => {
    soundEngine.playCatchSuccess();
    const updated = { ...userCloudProfile };
    const currentQty = updated.inventory[selectedItemKey] || 0;
    updated.inventory = {
      ...updated.inventory,
      [selectedItemKey]: currentQty + itemQuantity,
    };
    await syncUserToCloud(updated);
    await addSystemLog('admin_action', [userCloudProfile.uid], `Admin adicionou ${itemQuantity}x ${selectedItemKey}.`);
    onUpdateProfile(updated);
    const itemName = ITEMS_DATABASE[selectedItemKey]?.name || selectedItemKey;
    setMessage(`+${itemQuantity}x ${itemName} adicionados ao seu inventário!`);
  };

  const handleAddSingleStone = async (stoneKey: string, qty = 1) => {
    soundEngine.playCatchSuccess();
    const updated = {
      ...userCloudProfile,
      inventory: {
        ...userCloudProfile.inventory,
        [stoneKey]: (userCloudProfile.inventory[stoneKey] || 0) + qty,
      },
    };
    await syncUserToCloud(updated);
    await addSystemLog('admin_action', [userCloudProfile.uid], `Admin adicionou ${qty}x ${stoneKey}.`);
    onUpdateProfile(updated);
    const stoneName = ITEMS_DATABASE[stoneKey]?.name || stoneKey;
    setMessage(`+${qty}x ${stoneName} adicionada ao inventário!`);
  };

  const handleAddAllMegaStones = async () => {
    soundEngine.playLevelUp();
    const nextInv = { ...userCloudProfile.inventory };
    nextInv.key_stone = (nextInv.key_stone || 0) + 1;
    const allMegaStones = getAllMegaStoneConfigs();
    for (const s of allMegaStones) {
      nextInv[s.stoneId] = (nextInv[s.stoneId] || 0) + 1;
    }
    const updated = { ...userCloudProfile, inventory: nextInv };
    await syncUserToCloud(updated);
    await addSystemLog('admin_action', [userCloudProfile.uid], `Admin obteve Key Stone + todas as ${allMegaStones.length} Mega Pedras.`);
    onUpdateProfile(updated);
    setMessage(`💎 Key Stone + todas as ${allMegaStones.length} Mega Pedras adicionadas à sua bolsa!`);
  };

  const handleSpawnPokemon = async () => {
    soundEngine.playCatchSuccess();
    const baseData =
      (await fetchPokemonData(selectedPokedexId)) ||
      STARTERS_AND_POKEMON_DATABASE[selectedPokedexId] ||
      STARTERS_AND_POKEMON_DATABASE[1];
    const newPkmn = createPokemonInstance(baseData, level, isShiny);
    if (spawnCanDynamax) {
      newPkmn.canDynamax = true;
      newPkmn.isGigantamax = Boolean(getGigantamaxInfo(baseData.id));
    }

    const updated = { ...userCloudProfile };
    if (targetDestination === 'team') {
      if (updated.team.length < 6) {
        updated.team = [...updated.team, newPkmn];
      } else {
        updated.pcBox = [...updated.pcBox, newPkmn];
        setMessage(`${newPkmn.displayName} criado e enviado ao PC Box (time cheio).`);
      }
    } else {
      updated.pcBox = [...updated.pcBox, newPkmn];
    }

    if (!updated.pokedexCaught.includes(newPkmn.pokedexId)) {
      updated.pokedexCaught = [...updated.pokedexCaught, newPkmn.pokedexId];
    }
    if (!updated.pokedexSeen.includes(newPkmn.pokedexId)) {
      updated.pokedexSeen = [...updated.pokedexSeen, newPkmn.pokedexId];
    }

    await syncUserToCloud(updated);
    await addSystemLog('admin_action', [userCloudProfile.uid], `Admin gerou Pokémon ${newPkmn.displayName} Nv.${level}.`);
    onUpdateProfile(updated);
    setMessage(
      `⚡ ${newPkmn.displayName} Nível ${level} ${isShiny ? '✨ (Shiny)' : ''} ${
        spawnCanDynamax ? (newPkmn.isGigantamax ? '☁️ (Gigantamax)' : '☁️ (Dynamax)') : ''
      } gerado com sucesso!`
    );
  };

  const handleCreateOrUpdateEvent = async () => {
    setErrorMessage(null);
    if (!eventName.trim()) {
      setErrorMessage('Por favor informe um nome para o evento.');
      return;
    }

    soundEngine.playLevelUp();
    const now = new Date();
    const endDate = new Date(now.getTime() + eventDurationHours * 60 * 60 * 1000);

    const payload: Partial<GameEvent> = {
      id: editingEventId || undefined,
      name: eventName,
      description: eventDescription,
      shinyMultiplier: eventShinyMult,
      expMultiplier: eventExpMult,
      moneyMultiplier: eventMoneyMult,
      itemDropMultiplier: 1.5,
      allowRestrictedSpawns,
      allowInAllBiomes,
      targetBiomes: selectedBiomes.length > 0 ? selectedBiomes : undefined,
      boostedSpeciesBiomes: boostedSpeciesBiomes.length > 0 ? boostedSpeciesBiomes : undefined,
      spawnBoosts: boostedSpeciesId ? { [String(boostedSpeciesId)]: boostPercentage } : {},
      startDate: now.toISOString(),
      endDate: endDate.toISOString(),
      active: eventActiveImmediate,
      createdBy: userCloudProfile.email,
    };

    await saveGameEvent(payload);
    await addSystemLog('admin_action', [userCloudProfile.uid], `Admin salvou evento: ${eventName}.`);
    setMessage(`Evento "${eventName}" salvo com sucesso!`);

    // Reset Form
    setEditingEventId(null);
    setEventName('');
    setEventDescription('');
    setBoostedSpeciesBiomes([]);
    setSelectedBiomes([]);
    setAllowInAllBiomes(false);
    loadEvents();
  };

  const handleStartBroadcast = async () => {
    soundEngine.playLevelUp();
    const base =
      (await fetchPokemonData(broadcastSpeciesId)) ||
      STARTERS_AND_POKEMON_DATABASE[broadcastSpeciesId] ||
      STARTERS_AND_POKEMON_DATABASE[25];
    const name = base?.displayName || `Pokémon #${broadcastSpeciesId}`;

    let targetPlayerIds: string[] = [];
    if (broadcastAudience === 'subset' && onlineUsers.length > 0) {
      // Pick random subset of N players from onlineUsers
      const shuffled = [...onlineUsers].sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, Math.max(1, Math.min(onlineUsers.length, broadcastTargetCount)));
      targetPlayerIds = selected.map((u) => u.uid);
    }

    await setBroadcastEncounter({
      speciesId: broadcastSpeciesId,
      speciesName: name,
      level: broadcastLevel,
      isShiny: broadcastShiny,
      adminEmail: userCloudProfile.email,
      targetPlayerIds,
      targetCount: targetPlayerIds.length > 0 ? targetPlayerIds.length : undefined,
    });

    const audienceText =
      targetPlayerIds.length > 0
        ? `${targetPlayerIds.length} jogador(es) selecionado(s) online`
        : 'TODOS os jogadores online';

    await addSystemLog('admin_action', [userCloudProfile.uid], `Admin iniciou transmissão global para ${audienceText}: ${name} Nv.${broadcastLevel}.`);
    setMessage(`📡 Transmissão iniciada para ${audienceText}: ${name} Nv.${broadcastLevel}${broadcastShiny ? ' ✨ Shiny' : ''}!`);
  };

  const handleClearBroadcast = async () => {
    soundEngine.playFaint();
    await clearBroadcastEncounter();
    await addSystemLog('admin_action', [userCloudProfile.uid], `Admin encerrou a transmissão global.`);
    setMessage('🛑 Transmissão global cancelada com sucesso.');
  };

  const handleToggleEventActive = async (ev: GameEvent) => {
    setErrorMessage(null);
    try {
      const updated = { ...ev, active: !ev.active };
      await saveGameEvent(updated);
      soundEngine.playClick();
      await loadEvents();
    } catch (err: any) {
      console.error('Erro ao alternar status do evento:', err);
      setErrorMessage(`Erro ao atualizar evento: ${err?.message || 'Verifique sua conexão.'}`);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    setErrorMessage(null);
    setDeletingId(id);
    try {
      await deleteGameEvent(id);
      setEventsList((prev) => prev.filter((ev) => ev.id !== id));
      setConfirmDeleteEventId(null);
      soundEngine.playFaint();
      setMessage('🗑️ Evento excluído com sucesso do servidor!');
      await loadEvents();
    } catch (err: any) {
      console.error('Erro ao excluir evento:', err);
      setErrorMessage(`Erro ao excluir evento: ${err?.message || 'Permissão negada ou falha de rede.'}`);
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreateMission = async () => {
    setErrorMessage(null);
    if (!missionTitle.trim()) {
      setErrorMessage('Informe o título da missão!');
      return;
    }
    try {
      soundEngine.playLevelUp();
      const newMission: Partial<GameMission> = {
        title: missionTitle,
        description: missionDesc || 'Complete o objetivo para reivindicar a recompensa!',
        category: missionCategory,
        targetType: missionTargetType,
        targetValue: missionTargetValue || 3,
        rewardType: missionRewardType,
        rewardAmount: missionRewardType !== 'pokemon_encounter' ? missionRewardAmount : undefined,
        rewardItemId: missionRewardType === 'ball' ? missionRewardItemId : undefined,
        rewardPokemonId: missionRewardType === 'pokemon_encounter' ? missionRewardPokemonId : undefined,
        rewardPokemonLevel: missionRewardType === 'pokemon_encounter' ? missionRewardPokemonLevel : undefined,
        active: true,
        createdBy: userCloudProfile.email,
      };

      await saveMission(newMission);
      await addSystemLog('admin_action', [userCloudProfile.uid], `Admin criou missão: ${missionTitle}.`);
      setMessage(`Missão "${missionTitle}" publicada com sucesso para todos os jogadores!`);
      setMissionTitle('');
      setMissionDesc('');
    } catch (err: any) {
      console.error('Erro ao criar missão:', err);
      setErrorMessage(`Erro ao criar missão: ${err?.message || 'Verifique sua conexão.'}`);
    }
  };

  const handleDeleteMission = async (id: string) => {
    setErrorMessage(null);
    setDeletingId(id);
    try {
      await deleteMission(id);
      setMissionsList((prev) => prev.filter((m) => m.id !== id));
      setConfirmDeleteMissionId(null);
      soundEngine.playFaint();
      setMessage('🗑️ Missão removida com sucesso do servidor!');
    } catch (err: any) {
      console.error('Erro ao excluir missão:', err);
      setErrorMessage(`Erro ao excluir missão: ${err?.message || 'Permissão negada ou falha de rede.'}`);
    } finally {
      setDeletingId(null);
    }
  };

  const draftDynamaxCount = raidDraftPool.filter((e) => !e.isMega && e.isDynamax).length;
  const activePoolInfo = getActiveRaidPool(raidConfig);

  const handleRaidSpeciesChange = (newId: number) => {
    setRaidSpeciesId(newId);
    const isDmax = raidBossType === 'dynamax' && draftDynamaxCount < MAX_DYNAMAX_PER_POOL;
    const rec = getRecommendedRaidStats(newId, false, undefined, isDmax);
    setRaidLevel(rec.level);
    setRaidHpMult(rec.hpMultiplier);
    setRaidAtkMult(rec.atkMultiplier);
    setRaidCooldownMin(rec.cooldownMinutes);
  };

  const handleRaidBossTypeChange = (nextType: 'titan' | 'dynamax') => {
    const resolvedType = nextType === 'dynamax' && draftDynamaxCount >= MAX_DYNAMAX_PER_POOL ? 'titan' : nextType;
    setRaidBossType(resolvedType);
    const rec = getRecommendedRaidStats(raidSpeciesId, false, undefined, resolvedType === 'dynamax');
    setRaidLevel(rec.level);
    setRaidHpMult(rec.hpMultiplier);
    setRaidAtkMult(rec.atkMultiplier);
    setRaidCooldownMin(rec.cooldownMinutes);
  };

  const handleAddRaidPoolEntry = () => {
    setErrorMessage(null);
    const dex = NATIONAL_POKEDEX_INDEX[raidSpeciesId - 1];
    const gmax = getGigantamaxInfo(raidSpeciesId);
    const displayName = dex?.displayName || `Pokémon #${raidSpeciesId}`;
    const wantsDmax = raidBossType === 'dynamax';
    const isDmax = wantsDmax && draftDynamaxCount < MAX_DYNAMAX_PER_POOL;
    if (wantsDmax && !isDmax) {
      setErrorMessage(`Limite atingido: apenas ${MAX_DYNAMAX_PER_POOL} chefes Dynamax por rotação. Adicionado como Titã!`);
    }
    const rec = getRecommendedRaidStats(raidSpeciesId, false, undefined, isDmax);
    const entry: RaidScheduleEntry = {
      speciesId: raidSpeciesId,
      speciesName: displayName,
      isMega: false,
      isDynamax: isDmax,
      isTitan: !isDmax,
      level: Math.max(1, Math.min(100, raidLevel)),
      hpMultiplier: Math.max(2, raidHpMult),
      atkMultiplier: Math.max(1, raidAtkMult),
      cooldownMinutes: Math.max(1, raidCooldownMin),
      shinyChance: CLASSIC_SHINY_RATE,
      rewardMegaStoneId: rec.rewardMegaStoneId,
    };
    setRaidDraftPool((prev) => [...prev, entry]);
    if (isDmax && draftDynamaxCount + 1 >= MAX_DYNAMAX_PER_POOL) {
      setRaidBossType('titan');
    }
    soundEngine.playClick();
    setMessage(
      isDmax
        ? `☁️ ${displayName} adicionado como Reide Dynamax${gmax ? ` (${gmax.name})` : ''}!`
        : `⚔️ ${displayName} adicionado como Reide Titã (HP ${entry.hpMultiplier}x • ATK ${entry.atkMultiplier}x)!`
    );
  };

  const handleExcludeRaidSpecies = async (speciesId: number) => {
    setErrorMessage(null);
    const todayKey = getTodayKey();
    const dex = NATIONAL_POKEDEX_INDEX[speciesId - 1];
    const speciesName = dex?.displayName || `Pokémon #${speciesId}`;
    const nextExcluded = Array.from(new Set([...raidExcludedIds, speciesId]));
    const nextCustomPool = (raidConfig?.activePool || []).filter((e) => e.speciesId !== speciesId);
    setRaidExcludedIds(nextExcluded);
    setRaidDraftPool((prev) => prev.filter((e) => e.speciesId !== speciesId));

    try {
      const now = new Date();
      const cfg: RaidDailyConfig = {
        mode: raidConfig?.mode || raidMode,
        activePool: enforceDynamaxCapOnPool(nextCustomPool),
        excludedSpeciesIds: nextExcluded,
        excludedDateKey: todayKey,
        startsAt: raidConfig?.startsAt || now.toISOString(),
        endsAt: raidConfig?.endsAt || new Date(now.getTime() + 24 * 3600 * 1000).toISOString(),
        updatedBy: userCloudProfile.email,
        updatedAt: now.toISOString(),
      };
      await saveRaidConfig(cfg);
      soundEngine.playFaint();
      setMessage(`🚫 ${speciesName} foi retirado das reides de hoje!`);
    } catch (e: any) {
      setErrorMessage(`Erro ao retirar ${speciesName}: ${e?.message || 'Verifique sua conexão.'}`);
    }
  };

  const handleRestoreExcludedRaidSpecies = async (speciesId: number) => {
    setErrorMessage(null);
    const todayKey = getTodayKey();
    const dex = NATIONAL_POKEDEX_INDEX[speciesId - 1];
    const speciesName = dex?.displayName || `Pokémon #${speciesId}`;
    const nextExcluded = raidExcludedIds.filter((id) => id !== speciesId);
    setRaidExcludedIds(nextExcluded);

    try {
      const now = new Date();
      const cfg: RaidDailyConfig = {
        mode: raidConfig?.mode || raidMode,
        activePool: raidConfig?.activePool || [],
        excludedSpeciesIds: nextExcluded,
        excludedDateKey: todayKey,
        startsAt: raidConfig?.startsAt || now.toISOString(),
        endsAt: raidConfig?.endsAt || new Date(now.getTime() + 24 * 3600 * 1000).toISOString(),
        updatedBy: userCloudProfile.email,
        updatedAt: now.toISOString(),
      };
      await saveRaidConfig(cfg);
      soundEngine.playClick();
      setMessage(`✅ ${speciesName} voltou a poder aparecer nas reides de hoje!`);
    } catch (e: any) {
      setErrorMessage(`Erro ao restaurar ${speciesName}: ${e?.message || 'Verifique sua conexão.'}`);
    }
  };

  const handleSaveRaidSchedule = async () => {
    setErrorMessage(null);
    if (raidDraftPool.length === 0) {
      setErrorMessage('Adicione pelo menos 1 Pokémon na lista de reides antes de salvar!');
      return;
    }
    try {
      const now = new Date();
      const endsAt =
        raidMode === 'timed'
          ? new Date(now.getTime() + Math.max(1, raidDurationHours) * 3600 * 1000).toISOString()
          : new Date(now.getTime() + 24 * 3600 * 1000).toISOString();
      const cappedPool = enforceDynamaxCapOnPool(raidDraftPool);
      const cfg: RaidDailyConfig = {
        mode: raidMode,
        activePool: cappedPool,
        excludedSpeciesIds: raidExcludedIds,
        excludedDateKey: getTodayKey(),
        startsAt: now.toISOString(),
        endsAt,
        updatedBy: userCloudProfile.email,
        updatedAt: now.toISOString(),
      };
      await saveRaidConfig(cfg);
      setRaidDraftPool(cappedPool);
      soundEngine.playLevelUp();
      setMessage(
        raidMode === 'timed'
          ? `🔥 Rotação de Reides salva por ${raidDurationHours}h com ${cappedPool.length} chefe(s) (máx. 2 Dynamax)!`
          : `🔥 Rotação Diária de Reides salva com ${cappedPool.length} chefe(s) (máx. 2 Dynamax)!`
      );
    } catch (e: any) {
      setErrorMessage(`Erro ao salvar reides: ${e?.message || 'Verifique sua conexão.'}`);
    }
  };

  const handleResetRaidScheduleToAuto = async () => {
    setErrorMessage(null);
    try {
      await clearRaidConfig();
      setRaidDraftPool([]);
      setRaidExcludedIds([]);
      setMessage('♻️ Rotação e bloqueios voltaram para o sorteio automático diário!');
    } catch (e: any) {
      setErrorMessage(`Erro ao limpar rotação: ${e?.message || 'Tente novamente.'}`);
    }
  };

  const toggleBiomeSelection = (b: BiomeType) => {
    if (selectedBiomes.includes(b)) {
      setSelectedBiomes(selectedBiomes.filter((x) => x !== b));
    } else {
      setSelectedBiomes([...selectedBiomes, b]);
    }
  };

  // Filter events for scheduled events tab
  const nowIso = new Date().toISOString();
  const filteredEvents = eventsList.filter((e) => {
    if (eventTabFilter === 'active') {
      return e.active && (!e.startDate || e.startDate <= nowIso) && (!e.endDate || e.endDate >= nowIso);
    }
    if (eventTabFilter === 'scheduled') {
      return e.startDate && e.startDate > nowIso;
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="bg-slate-900 border border-amber-500/50 w-full max-w-3xl rounded-3xl p-5 sm:p-6 relative shadow-2xl text-slate-100 max-h-[92vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-400 hover:text-white p-2 rounded-xl bg-slate-800/60 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5 border-b border-slate-800 pb-4">
          <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40">
            <Crown className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white flex items-center gap-2">
              Painel de Administrador
              <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-full uppercase">
                Master Admin
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Gerencie recursos, crie eventos e transmita encontros globais para a comunidade.
            </p>
          </div>
        </div>

        {/* Notification Toasts */}
        {message && (
          <div className="mb-4 p-3 bg-emerald-950/70 border border-emerald-800 rounded-xl text-emerald-300 text-xs font-semibold flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>{message}</span>
            </div>
            <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 p-3 bg-red-950/70 border border-red-800 rounded-xl text-red-300 text-xs font-semibold flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2">
              <X className="w-4 h-4 text-red-400" />
              <span>{errorMessage}</span>
            </div>
            <button onClick={() => setErrorMessage(null)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Tabs Navigation */}
        <div className="flex gap-2 border-b border-slate-800 pb-3 mb-5 overflow-x-auto">
          <button
            onClick={() => setActiveTab('resources')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'resources'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-4 h-4" /> Recursos & Spawns
          </button>

          <button
            onClick={() => setActiveTab('broadcast')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'broadcast'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Radio className="w-4 h-4" /> Encontro Global
            {onlineUsers.length > 0 && (
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-950 text-emerald-400 font-bold border border-slate-700">
                🟢 {onlineUsers.length} online
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('events')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'events'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" /> Eventos & Agendamentos
          </button>

          <button
            onClick={() => setActiveTab('missions')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'missions'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Compass className="w-4 h-4" /> Missões & Tarefas
          </button>

          <button
            onClick={() => setActiveTab('raids')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'raids'
                ? 'bg-fuchsia-600 text-white shadow-md shadow-fuchsia-600/30'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Flame className="w-4 h-4" /> Reides
          </button>
        </div>

        {/* TAB 1: RESOURCES & SPAWN */}
        {activeTab === 'resources' && (
          <div className="space-y-5">
            {/* Firebase Storage Cleanup Tool */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-emerald-400" /> Otimização & Limpeza do Firebase
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Apaga todos os logs antigos, reides encerradas/canceladas, batalhas PvP finalizadas, convites, pedidos de amizade e presentes já resolvidos.
                </p>
              </div>
              <button
                type="button"
                disabled={isCleaningDb}
                onClick={async () => {
                  setIsCleaningDb(true);
                  setErrorMessage(null);
                  try {
                    const summary = await cleanupTemporaryFirestoreData();
                    if (summary.deletedTotal === 0) {
                      setMessage('✨ O Firebase já está totalmente limpo — nenhum dado temporário encontrado!');
                    } else {
                      const details = Object.entries(summary.breakdown)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(', ');
                      setMessage(`🧹 Limpeza concluída! ${summary.deletedTotal} registros temporários deletados (${details}).`);
                    }
                    soundEngine.playCatchSuccess();
                  } catch (e: any) {
                    setErrorMessage(e?.message || 'Erro ao limpar dados temporários do Firebase.');
                  } finally {
                    setIsCleaningDb(false);
                  }
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-md shrink-0 active:scale-95 transition-all"
              >
                {isCleaningDb ? 'Limpando...' : 'Limpar Lixo do Firebase'}
              </button>
            </div>

            {/* Money Injection */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-400" /> Injetar PokéDólares
              </h4>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={moneyAmount}
                  onChange={(e) => setMoneyAmount(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-emerald-400 font-bold flex-1"
                />
                <button
                  onClick={handleAddMoney}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow-md active:scale-95"
                >
                  Adicionar
                </button>
              </div>
            </div>

            {/* Battle Pass Testing XP & Global Reset */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-purple-500/40 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-purple-300 uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-4 h-4 text-fuchsia-400" /> Passe de Batalha (Testes & Reset)
                </h4>
                <span className="text-[11px] font-mono font-bold text-purple-200 bg-purple-500/15 border border-purple-500/35 px-2.5 py-0.5 rounded-lg">
                  Seu XP atual: {(userCloudProfile.battlePassXp || 0).toLocaleString('pt-BR')} XP
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="number"
                  min={1}
                  value={bpXpAmount}
                  onChange={(e) => setBpXpAmount(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-purple-300 font-bold flex-1 min-w-[120px]"
                  placeholder="Quantidade de XP"
                />
                <button
                  type="button"
                  onClick={() => handleAddBattlePassXp()}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl transition-all shadow-md active:scale-95"
                >
                  + Adicionar XP
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {[500, 2000, 13500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAddBattlePassXp(preset)}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-purple-950/60 text-purple-200 border border-purple-500/30 rounded-lg text-[11px] font-bold transition-all active:scale-95"
                  >
                    +{preset.toLocaleString('pt-BR')} XP{preset === 13500 ? ' (Nív. 20)' : ''}
                  </button>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  Zera XP, recompensas resgatadas e encontros pendentes do passe de <strong className="text-rose-300">todos</strong> os jogadores.
                </span>
                {confirmResetAllBp ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isResettingAllBp}
                      onClick={handleResetAllBattlePasses}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-black text-xs rounded-lg active:scale-95"
                    >
                      {isResettingAllBp ? 'Resetando...' : 'Confirmar Reset Global'}
                    </button>
                    <button
                      type="button"
                      disabled={isResettingAllBp}
                      onClick={() => setConfirmResetAllBp(false)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-lg"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAllBp(true)}
                    className="px-3.5 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 font-bold text-xs rounded-xl shrink-0 active:scale-95 transition-all"
                  >
                    Resetar Passe de Todos
                  </button>
                )}
              </div>
            </div>

            {/* Item Injection */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Package className="w-4 h-4 text-sky-400" /> Adicionar Itens à Bolsa
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={selectedItemKey}
                  onChange={(e) => setSelectedItemKey(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                >
                  {Object.entries(ITEMS_DATABASE).map(([k, item]) => (
                    <option key={k} value={k}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={itemQuantity}
                  onChange={(e) => setItemQuantity(Number(e.target.value))}
                  min={1}
                  max={999}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-sky-400 font-bold"
                />
              </div>
              <button
                onClick={handleAddItem}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl transition-all shadow-md active:scale-95"
              >
                Adicionar Itens ao Inventário
              </button>
            </div>

            {/* Admin Mega Stones & Key Stone Grabber */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-fuchsia-500/40 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-xs font-bold text-fuchsia-300 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-fuchsia-400" /> Key Stone & Mega Pedras (Admin)
                </h4>
                <button
                  type="button"
                  onClick={handleAddAllMegaStones}
                  className="px-3 py-1.5 bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 text-white font-black text-[11px] rounded-xl shadow-md active:scale-95 transition-all"
                >
                  💎 Obter Key Stone + Todas as {getAllMegaStoneConfigs().length} Mega Pedras
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                {(() => {
                  const keyStoneItem = ITEMS_DATABASE['key_stone'];
                  const keyQty = userCloudProfile.inventory['key_stone'] || 0;
                  return (
                    <button
                      type="button"
                      onClick={() => handleAddSingleStone('key_stone', 1)}
                      className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 hover:bg-fuchsia-950/40 border border-fuchsia-500/40 text-left transition-all active:scale-95"
                    >
                      <img
                        src={keyStoneItem?.sprite}
                        alt={keyStoneItem?.name || 'Key Stone'}
                        className="w-7 h-7 object-contain shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-fuchsia-200 truncate">
                          {keyStoneItem?.name || 'Key Stone'}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">Possui: {keyQty} (+1)</div>
                      </div>
                    </button>
                  );
                })()}
                {getAllMegaStoneConfigs().map((stone) => {
                  const qty = userCloudProfile.inventory[stone.stoneId] || 0;
                  return (
                    <button
                      key={stone.stoneId}
                      type="button"
                      onClick={() => handleAddSingleStone(stone.stoneId, 1)}
                      className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-fuchsia-500/40 text-left transition-all active:scale-95"
                    >
                      <img
                        src={stone.sprite}
                        alt={stone.stoneName}
                        className="w-7 h-7 object-contain shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-white truncate">{stone.stoneName}</div>
                        <div className="text-[10px] font-mono text-slate-400">Possui: {qty} (+1)</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Spawn Any Pokemon (With Universal Search Picker across 1 to 1025) */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-amber-400" /> Gerar Pokémon
              </h4>

              {/* Universal Search Picker */}
              <PokemonSearchPicker
                selectedId={selectedPokedexId}
                onSelect={(id) => setSelectedPokedexId(id)}
                label="Pesquisar Qualquer Pokémon da Pokédex (1 a 1025):"
                allowBosses={false}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Nível (1 - 100):</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={level}
                    onChange={(e) => setLevel(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Destino:</label>
                  <select
                    value={targetDestination}
                    onChange={(e) => setTargetDestination(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="team">Time Atual</option>
                    <option value="box">PC Box</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="shiny-check"
                    checked={isShiny}
                    onChange={(e) => setIsShiny(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400"
                  />
                  <label htmlFor="shiny-check" className="text-xs font-bold text-amber-300 cursor-pointer">
                    ✨ Gerar como Pokémon Shiny (Variante Rara)
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="dynamax-check"
                    checked={spawnCanDynamax}
                    onChange={(e) => setSpawnCanDynamax(e.target.checked)}
                    className="w-4 h-4 rounded text-rose-500 focus:ring-rose-400"
                  />
                  <label htmlFor="dynamax-check" className="text-xs font-bold text-rose-300 cursor-pointer">
                    ☁️ Apto a Dynamax / Gigantamax (como Pokémon capturado em Reide)
                  </label>
                </div>
                {spawnCanDynamax && getGigantamaxInfo(selectedPokedexId) && (
                  <p className="text-[10px] font-bold text-rose-400 pl-6">
                    Este Pokémon possui forma especial: {getGigantamaxInfo(selectedPokedexId)?.name}!
                  </p>
                )}
              </div>

              <button
                onClick={handleSpawnPokemon}
                className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/20 active:scale-95 transition-all"
              >
                Gerar Pokémon e Adicionar
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: GLOBAL BROADCAST ENCOUNTER */}
        {activeTab === 'broadcast' && (
          <div className="space-y-5">
            {/* Online Presence & Target Selection Card */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  Jogadores Conectados no Servidor
                </span>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                  {onlineUsers.length} Online
                </span>
              </div>

              {onlineUsers.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 max-h-24 overflow-y-auto">
                  {onlineUsers.map((u) => (
                    <span
                      key={u.uid}
                      className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700"
                    >
                      🟢 {u.nickname || 'Treinador'}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Nenhum outro jogador detectado recentemente nos últimos segundos.
                </p>
              )}

              {/* Target Audience Toggle */}
              <div className="pt-2 border-t border-slate-800/80 space-y-2">
                <label className="block text-xs font-bold text-slate-300">
                  Destinatários do Encontro Global:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBroadcastAudience('all')}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      broadcastAudience === 'all'
                        ? 'bg-rose-500/20 border-rose-500 text-white font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div>🌍 Todos os Jogadores Online</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Transmite para 100% dos conectados</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBroadcastAudience('subset')}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      broadcastAudience === 'subset'
                        ? 'bg-rose-500/20 border-rose-500 text-white font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div>🎯 Número Específico de Jogadores</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Sorteia N jogadores online aleatórios</div>
                  </button>
                </div>

                {broadcastAudience === 'subset' && (
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-300 font-semibold">
                      Quantos jogadores online devem receber?
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, onlineUsers.length)}
                      value={broadcastTargetCount}
                      onChange={(e) => setBroadcastTargetCount(Math.max(1, Number(e.target.value)))}
                      className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-rose-400 text-center"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Live Status Card */}
            <div
              className={`p-4 rounded-2xl border transition-all ${
                currentBroadcast && currentBroadcast.active
                  ? 'bg-gradient-to-r from-rose-950/80 via-slate-900 to-purple-950/80 border-rose-500/50 shadow-xl shadow-rose-950/30'
                  : 'bg-slate-950 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                  <Radio
                    className={`w-4 h-4 ${
                      currentBroadcast?.active ? 'text-rose-400 animate-pulse' : 'text-slate-500'
                    }`}
                  />
                  <span>Status da Transmissão Global</span>
                </span>
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                    currentBroadcast?.active
                      ? 'bg-rose-500/20 text-rose-300 border-rose-400/40 animate-pulse'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {currentBroadcast?.active ? 'AO VIVO • ATIVO NO SERVIDOR' : 'INATIVO'}
                </span>
              </div>

              {currentBroadcast && currentBroadcast.active ? (
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <img
                      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${
                        currentBroadcast.isShiny ? 'shiny/' : ''
                      }${currentBroadcast.speciesId}.png`}
                      alt={currentBroadcast.speciesName}
                      className="w-16 h-16 object-contain drop-shadow-lg"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png';
                      }}
                    />
                    <div>
                      <div className="text-base font-black text-white flex items-center gap-2">
                        <span>
                          {currentBroadcast.isShiny
                            ? `✨ ${currentBroadcast.speciesName}`
                            : currentBroadcast.speciesName}
                        </span>
                        <span className="text-xs font-bold text-rose-400 bg-rose-950 px-2 py-0.5 rounded-lg border border-rose-800">
                          Nv. {currentBroadcast.level}
                        </span>
                      </div>
                      <p className="text-xs text-rose-200/90 mt-0.5">
                        Transmitido por <strong className="font-mono text-white">{currentBroadcast.createdBy}</strong>
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {currentBroadcast.targetPlayerIds && currentBroadcast.targetPlayerIds.length > 0
                          ? `Transmitido exclusivamente para ${currentBroadcast.targetPlayerIds.length} jogador(es) selecionados!`
                          : 'O próximo encontro selvagem na Grama de todos os jogadores conectados será este!'}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleClearBroadcast}
                    className="px-4 py-2 bg-slate-800 hover:bg-rose-900/60 text-rose-300 border border-rose-600/50 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4" /> Cancelar Transmissão
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Nenhum encontro global está ativo no momento. Use o formulário abaixo para forçar o próximo encontro
                  dos jogadores.
                </p>
              )}
            </div>

            {/* Broadcast Form with Universal Picker */}
            <div className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Sparkles className="w-4 h-4 text-rose-400" />
                <h4 className="font-bold text-sm text-white">Configurar Novo Encontro Global</h4>
              </div>

              <PokemonSearchPicker
                selectedId={broadcastSpeciesId}
                onSelect={(id) => setBroadcastSpeciesId(id)}
                label="Espécie do Pokémon para Encontro Global (Pokédex #1 a #1025):"
                allowBosses={false}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Nível do Pokémon (1-100):</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={broadcastLevel}
                    onChange={(e) => setBroadcastLevel(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono"
                  />
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={broadcastShiny}
                      onChange={(e) => setBroadcastShiny(e.target.checked)}
                      className="w-4 h-4 rounded text-rose-500 focus:ring-rose-400"
                    />
                    <span className="text-xs font-bold text-amber-300">✨ Forçar Variante Shiny</span>
                  </label>
                </div>
              </div>

              <button
                onClick={handleStartBroadcast}
                className="w-full py-3 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white font-black text-xs rounded-xl shadow-lg shadow-rose-600/20 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <Radio className="w-4 h-4" />
                Iniciar Transmissão de Encontro Global
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: EVENTS & SCHEDULES */}
        {activeTab === 'events' && (
          <div className="space-y-5">
            {/* Event Form */}
            <div className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-400" />
                {editingEventId ? 'Editar Evento do Servidor' : 'Criar & Programar Novo Evento'}
              </h4>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Nome do Evento:</label>
                  <input
                    type="text"
                    placeholder="Ex: Festival dos Raios de Pikachu"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Descrição & Bônus:</label>
                  <input
                    type="text"
                    placeholder="Ex: Pikachu 3x mais comum, 2x Shiny e dobro de Pokedólares!"
                    value={eventDescription}
                    onChange={(e) => setEventDescription(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-purple-500"
                  />
                </div>

                {/* Modifiers Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
                    <label className="block text-[11px] font-bold text-amber-400 mb-1">✨ Shiny Multiplier</label>
                    <select
                      value={eventShinyMult}
                      onChange={(e) => setEventShinyMult(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-amber-300 font-bold"
                    >
                      <option value={1.0}>1x (Padrão)</option>
                      <option value={2.0}>2x Chance</option>
                      <option value={3.0}>3x Chance</option>
                      <option value={5.0}>5x Chance</option>
                    </select>
                  </div>

                  <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
                    <label className="block text-[11px] font-bold text-sky-400 mb-1">📈 Bônus EXP</label>
                    <select
                      value={eventExpMult}
                      onChange={(e) => setEventExpMult(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-sky-300 font-bold"
                    >
                      <option value={1.0}>1x (Normal)</option>
                      <option value={1.5}>1.5x (+50%)</option>
                      <option value={2.0}>2x (Dobro)</option>
                      <option value={3.0}>3x (Triplo)</option>
                    </select>
                  </div>

                  <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
                    <label className="block text-[11px] font-bold text-emerald-400 mb-1">💰 Bônus Moedas</label>
                    <select
                      value={eventMoneyMult}
                      onChange={(e) => setEventMoneyMult(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-emerald-300 font-bold"
                    >
                      <option value={1.0}>1x (Normal)</option>
                      <option value={1.5}>1.5x (+50%)</option>
                      <option value={2.0}>2x (Dobro)</option>
                    </select>
                  </div>

                  <div className="bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
                    <label className="block text-[11px] font-bold text-indigo-400 mb-1">⏱ Duração (Horas)</label>
                    <select
                      value={eventDurationHours}
                      onChange={(e) => setEventDurationHours(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-indigo-300 font-bold"
                    >
                      <option value={2}>2 Horas</option>
                      <option value={6}>6 Horas</option>
                      <option value={12}>12 Horas</option>
                      <option value={24}>24 Horas (1 dia)</option>
                      <option value={72}>72 Horas (3 dias)</option>
                      <option value={168}>168 Horas (1 sem)</option>
                    </select>
                  </div>
                </div>

                {/* Species Boost with Universal Picker & All Biomes Option */}
                <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800 space-y-3">
                  <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5" /> Aumento de Aparição de Espécie Específica:
                  </span>

                  <PokemonSearchPicker
                    selectedId={boostedSpeciesId}
                    onSelect={(id) => setBoostedSpeciesId(id)}
                    label="Espécie Alvo em Destaque (Pesquise qualquer espécie da Pokédex #1 a #1025):"
                    allowBosses={false}
                  />

                  {/* Allow in ALL Biomes Checkbox */}
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-purple-950/40 border border-purple-800/40 cursor-pointer transition-all hover:bg-purple-900/30">
                    <input
                      type="checkbox"
                      checked={allowInAllBiomes}
                      onChange={(e) => setAllowInAllBiomes(e.target.checked)}
                      className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                    />
                    <div>
                      <span className="text-xs font-bold text-purple-200">
                        🌍 Permitir espécie em QUALQUER bioma (inclusive oceanos, cavernas e vulcões)
                      </span>
                      <p className="text-[10px] text-purple-300/70">
                        Se ativado, o Pokémon aparecerá em todos os cenários sem restrições de habitat.
                      </p>
                    </div>
                  </label>
                </div>

                <button
                  onClick={handleCreateOrUpdateEvent}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95"
                >
                  {editingEventId ? 'Atualizar Evento' : 'Publicar Evento no Servidor'}
                </button>
              </div>
            </div>

            {/* Events Sub-Tabs: All, Active, Scheduled */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-400" />
                Eventos Cadastrados no Servidor ({filteredEvents.length})
              </h4>

              <div className="flex gap-1">
                {(['all', 'active', 'scheduled'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setEventTabFilter(tab)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      eventTabFilter === tab
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    {tab === 'all' ? 'Todos' : tab === 'active' ? '🟢 Ao Vivo' : '📅 Agendados'}
                  </button>
                ))}
              </div>
            </div>

            {/* Events List */}
            {filteredEvents.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-xs bg-slate-950 rounded-2xl border border-slate-800">
                Nenhum evento nesta categoria.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredEvents.map((ev) => {
                  const now = new Date().toISOString();
                  const isRunning = ev.active && (!ev.endDate || now <= ev.endDate);
                  const isScheduled = ev.startDate && ev.startDate > now;

                  return (
                    <div
                      key={ev.id}
                      className={`p-3.5 rounded-2xl border transition-all bg-slate-950 flex flex-col sm:flex-row justify-between sm:items-center gap-3 ${
                        isRunning
                          ? 'border-emerald-500/50 shadow-md shadow-emerald-950/30'
                          : isScheduled
                          ? 'border-purple-500/50'
                          : 'border-slate-800 opacity-70'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                              isRunning
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : isScheduled
                                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {isRunning ? '🟢 AO VIVO' : isScheduled ? '📅 AGENDADO' : '⚪ PAUSADO / ENCERRADO'}
                          </span>
                          <h5 className="font-bold text-sm text-white">{ev.name}</h5>
                        </div>

                        <p className="text-xs text-slate-400">{ev.description}</p>

                        <div className="flex items-center gap-2 flex-wrap text-[11px] font-medium text-slate-400 pt-1">
                          {ev.shinyMultiplier > 1 && (
                            <span className="text-amber-400 font-bold bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-800/40">
                              ✨ {ev.shinyMultiplier}x Shiny
                            </span>
                          )}
                          {ev.expMultiplier > 1 && (
                            <span className="text-sky-400 font-bold bg-sky-950/40 px-1.5 py-0.5 rounded border border-sky-800/40">
                              📈 {ev.expMultiplier}x EXP
                            </span>
                          )}
                          {ev.allowInAllBiomes && (
                            <span className="text-purple-400 font-bold bg-purple-950/40 px-1.5 py-0.5 rounded border border-purple-800/40">
                              🌍 Qualquer Bioma
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 self-end sm:self-center">
                        <button
                          onClick={() => handleToggleEventActive(ev)}
                          className={`p-2 rounded-xl text-xs font-bold border transition-all ${
                            ev.active
                              ? 'bg-amber-950/40 border-amber-500/40 text-amber-300 hover:bg-amber-900/60'
                              : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60'
                          }`}
                          title={ev.active ? 'Pausar Evento' : 'Ativar Evento'}
                        >
                          {ev.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </button>

                        {confirmDeleteEventId === ev.id ? (
                          <div className="flex items-center gap-1 bg-red-950/80 border border-red-700/70 rounded-xl p-1">
                            <button
                              onClick={() => handleDeleteEvent(ev.id)}
                              disabled={deletingId === ev.id}
                              className="px-2.5 py-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-lg text-[11px] font-bold transition-colors"
                            >
                              {deletingId === ev.id ? 'Excluindo...' : 'Confirmar'}
                            </button>
                            <button
                              onClick={() => setConfirmDeleteEventId(null)}
                              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-bold transition-colors"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteEventId(ev.id)}
                            className="p-2 bg-red-950/40 hover:bg-red-900/60 text-red-400 rounded-xl border border-red-800/50 transition-colors"
                            title="Excluir Evento"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: MISSIONS MANAGEMENT */}
        {activeTab === 'missions' && (
          <div className="space-y-5">
            {/* Create Mission Form */}
            <div className="bg-slate-950 p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Compass className="w-4 h-4 text-emerald-400" />
                <h4 className="font-bold text-sm text-white">Criar Nova Missão para a Comunidade</h4>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Título da Missão:</label>
                  <input
                    type="text"
                    placeholder="Ex: Mestre das Batalhas"
                    value={missionTitle}
                    onChange={(e) => setMissionTitle(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Descrição do Desafio:</label>
                  <input
                    type="text"
                    placeholder="Ex: Vença 5 batalhas contra Pokémon selvagens."
                    value={missionDesc}
                    onChange={(e) => setMissionDesc(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Tipo de Objetivo:</label>
                    <select
                      value={missionTargetType}
                      onChange={(e) => setMissionTargetType(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      <option value="win_battles">Vencer Batalhas</option>
                      <option value="catch_pokemon">Capturar Pokémon</option>
                      <option value="super_effective">Ataques Super Efetivos</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Meta Numérica:</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={missionTargetValue}
                      onChange={(e) => setMissionTargetValue(Math.max(1, Number(e.target.value)))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono"
                    />
                  </div>
                </div>

                {/* Reward Configuration */}
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-3">
                  <label className="block text-xs font-bold text-amber-400">
                    🎁 Configuração da Recompensa:
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Tipo de Recompensa:</label>
                      <select
                        value={missionRewardType}
                        onChange={(e) => setMissionRewardType(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      >
                        <option value="battle_pass_xp">⚡ XP do Passe de Batalha</option>
                        <option value="ball">⚾ Pokébolas</option>
                        <option value="money">💰 PokéDólares</option>
                        <option value="pokemon_encounter">🐾 Encontro com Pokémon</option>
                      </select>
                    </div>

                    {missionRewardType === 'battle_pass_xp' && (
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Quantidade de XP:</label>
                        <input
                          type="number"
                          value={missionRewardAmount}
                          onChange={(e) => setMissionRewardAmount(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-yellow-400 font-bold"
                        />
                      </div>
                    )}

                    {missionRewardType === 'money' && (
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Valor em $:</label>
                        <input
                          type="number"
                          value={missionRewardAmount}
                          onChange={(e) => setMissionRewardAmount(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-emerald-400 font-bold"
                        />
                      </div>
                    )}

                    {missionRewardType === 'ball' && (
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Tipo de Pokébola:</label>
                        <select
                          value={missionRewardItemId}
                          onChange={(e) => setMissionRewardItemId(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                        >
                          <option value="poke_ball">Poké Bola</option>
                          <option value="great_ball">Great Bola</option>
                          <option value="ultra_ball">Ultra Bola</option>
                          <option value="master_ball">Master Bola</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {missionRewardType === 'pokemon_encounter' && (
                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      <PokemonSearchPicker
                        selectedId={missionRewardPokemonId}
                        onSelect={(id) => setMissionRewardPokemonId(id)}
                        label="Pokémon da Recompensa (Pokédex #1 a #1025):"
                        allowBosses={false}
                      />
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Nível do Pokémon:</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={missionRewardPokemonLevel}
                          onChange={(e) => setMissionRewardPokemonLevel(Number(e.target.value))}
                          className="w-24 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-purple-300 font-bold"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleCreateMission}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-4 h-4" />
                  Publicar Missão para Todos os Jogadores
                </button>
              </div>
            </div>

            {/* Existing Missions List */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Compass className="w-4 h-4 text-emerald-400" />
                Missões Ativas no Banco ({missionsList.length})
              </h4>

              {missionsList.length === 0 ? (
                <div className="p-6 text-center text-slate-500 text-xs bg-slate-950 rounded-2xl border border-slate-800">
                  Nenhuma missão personalizada salva no Firestore. As missões padrão do sistema serão exibidas aos jogadores.
                </div>
              ) : (
                <div className="space-y-2">
                  {missionsList.map((m) => (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div>
                        <h5 className="font-bold text-sm text-white">{m.title}</h5>
                        <p className="text-xs text-slate-400">{m.description}</p>
                        <div className="text-[11px] text-emerald-400 font-semibold mt-1">
                          Meta: {m.targetValue} ({m.targetType}) • Recompensa: {m.rewardType}
                        </div>
                      </div>
                      {confirmDeleteMissionId === m.id ? (
                        <div className="flex items-center gap-1 bg-red-950/80 border border-red-700/70 rounded-xl p-1 shrink-0">
                          <button
                            onClick={() => handleDeleteMission(m.id)}
                            disabled={deletingId === m.id}
                            className="px-2.5 py-1 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-lg text-[11px] font-bold transition-colors"
                          >
                            {deletingId === m.id ? 'Excluindo...' : 'Confirmar'}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteMissionId(null)}
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-bold transition-colors"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteMissionId(m.id)}
                          className="p-2 rounded-lg bg-red-950/40 text-red-400 hover:bg-red-900/60 border border-red-800/40 transition-colors shrink-0"
                          title="Excluir Missão"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: RAIDS SCHEDULE */}
        {activeTab === 'raids' && (
          <div className="space-y-4">
            {/* Active Today Pool + Ban/Remove Specific Species */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-amber-500/40 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h4 className="text-xs font-black text-amber-300 uppercase tracking-wider flex items-center gap-2">
                  <Crown className="w-4 h-4" /> Chefes Ativos Hoje — {activePoolInfo.label}
                </h4>
                <span className="text-[10px] font-mono text-slate-400">
                  Máx. {MAX_DYNAMAX_PER_POOL} Dynamax • Restante: Titãs
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {activePoolInfo.pool.map((entry, idx) => (
                  <div
                    key={`active_${entry.speciesId}_${idx}`}
                    className={`flex items-center justify-between p-2 rounded-xl border gap-2 ${
                      entry.isDynamax
                        ? 'bg-rose-950/25 border-rose-500/40'
                        : 'bg-amber-950/20 border-amber-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={getRaidEntrySpriteUrl(entry.speciesId, entry.isMega, entry.megaFormId, 'modern', false, entry.isDynamax)}
                        alt={entry.speciesName}
                        data-pokemon-sprite="true"
                        referrerPolicy="no-referrer"
                        className={`w-9 h-9 object-contain shrink-0 ${entry.isDynamax ? 'dynamax-sprite-effect scale-110' : 'titan-sprite-effect'}`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {entry.speciesName}{' '}
                          {entry.isDynamax ? (
                            <span className="text-[9px] text-rose-300 font-black">[DYNAMAX]</span>
                          ) : (
                            <span className="text-[9px] text-amber-300 font-black">[TITÃ]</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          HP {entry.hpMultiplier}x • ATK {entry.atkMultiplier}x
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleExcludeRaidSpecies(entry.speciesId)}
                      className="px-2.5 py-1.5 rounded-lg bg-red-950/70 hover:bg-red-900 text-red-300 border border-red-700/50 text-[10px] font-black shrink-0"
                      title={`Retirar ${entry.speciesName} das reides de hoje`}
                    >
                      Retirar Hoje
                    </button>
                  </div>
                ))}
              </div>

              {/* Manual Species Ban Picker (e.g. Litten) */}
              <div className="border-t border-slate-800 pt-3 space-y-2">
                <div className="flex flex-col sm:flex-row gap-2 items-end">
                  <div className="flex-1 w-full">
                    <PokemonSearchPicker
                      selectedId={raidBanSpeciesId}
                      onSelect={(id) => setRaidBanSpeciesId(id)}
                      label="Retirar qualquer Pokémon das Reides de hoje (ex: Litten):"
                      allowBosses={false}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleExcludeRaidSpecies(raidBanSpeciesId)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-red-600/80 hover:bg-red-500 text-white text-xs font-black shrink-0"
                  >
                    🚫 Retirar Hoje
                  </button>
                </div>

                {raidExcludedIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {raidExcludedIds.map((id) => {
                      const dex = NATIONAL_POKEDEX_INDEX[id - 1];
                      return (
                        <button
                          key={`ban_${id}`}
                          type="button"
                          onClick={() => handleRestoreExcludedRaidSpecies(id)}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-950/70 hover:bg-red-900/70 border border-red-500/40 text-[11px] font-bold text-red-200"
                          title="Clique para permitir novamente hoje"
                        >
                          🚫 {dex?.displayName || `#${id}`} <span className="text-red-400">×</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-2xl border border-fuchsia-500/40 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h4 className="text-xs font-black text-fuchsia-300 uppercase tracking-wider flex items-center gap-2">
                  <Flame className="w-4 h-4" /> Configurar Rotação Personalizada (Dia ou Período)
                </h4>
                {raidConfig && raidConfig.activePool?.length > 0 && (
                  <span className="text-[10px] font-mono bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-lg">
                    Ativo: {raidConfig.mode === 'timed' ? 'Por Tempo' : 'Diário'} ({raidConfig.activePool.length})
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 block mb-1">Duração / Modo</label>
                  <select
                    value={raidMode}
                    onChange={(e) => setRaidMode(e.target.value as 'daily' | 'timed')}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-bold"
                  >
                    <option value="daily">Rotação do Dia (24h)</option>
                    <option value="timed">Período Personalizado (Horas)</option>
                  </select>
                </div>

                {raidMode === 'timed' && (
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 block mb-1">Duração (horas)</label>
                    <input
                      type="number"
                      min={1}
                      max={168}
                      value={raidDurationHours}
                      onChange={(e) => setRaidDurationHours(Number(e.target.value) || 1)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono font-bold"
                    />
                  </div>
                )}
              </div>

              <div className="border-t border-slate-800 pt-3 space-y-3">
                <PokemonSearchPicker
                  selectedId={raidSpeciesId}
                  onSelect={(id) => handleRaidSpeciesChange(id)}
                  label="Escolher Pokémon para adicionar na Reide (pesquise pelo # ou nome)"
                  allowBosses={false}
                />

                {/* Boss Type Selector: Only 2 Dynamax allowed; rest are Titans */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRaidBossTypeChange('titan')}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      raidBossType === 'titan'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100 font-black'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div>⚔️ Chefe Titã</div>
                    <div className="text-[10px] opacity-80">HP e dano aumentados • Não vira Dynamax</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRaidBossTypeChange('dynamax')}
                    disabled={draftDynamaxCount >= MAX_DYNAMAX_PER_POOL}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                      raidBossType === 'dynamax'
                        ? 'bg-rose-500/20 border-rose-400 text-rose-100 font-black'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    } ${draftDynamaxCount >= MAX_DYNAMAX_PER_POOL ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <div>☁️ Chefe Dynamax ({draftDynamaxCount}/{MAX_DYNAMAX_PER_POOL})</div>
                    <div className="text-[10px] opacity-80">
                      {getGigantamaxInfo(raidSpeciesId)
                        ? `Forma ${getGigantamaxInfo(raidSpeciesId)?.name}`
                        : draftDynamaxCount >= MAX_DYNAMAX_PER_POOL
                        ? 'Limite de 2 atingido'
                        : 'Pode usar Dynamax • Shiny 1/4096'}
                    </div>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400">Nível Base (escala)</label>
                    <input type="number" min={1} max={100} value={raidLevel} onChange={(e) => setRaidLevel(Number(e.target.value) || 82)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400">HP Mult (x)</label>
                    <input type="number" min={2} max={100} step={0.5} value={raidHpMult} onChange={(e) => setRaidHpMult(Number(e.target.value) || 16)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400">ATK Mult (x)</label>
                    <input type="number" min={1} max={6} step={0.05} value={raidAtkMult} onChange={(e) => setRaidAtkMult(Number(e.target.value) || 1.9)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400">Cooldown (min)</label>
                    <input type="number" min={1} max={720} value={raidCooldownMin} onChange={(e) => setRaidCooldownMin(Number(e.target.value) || 15)} className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white" />
                  </div>
                </div>
                <p className="text-[10px] text-slate-500">
                  Na batalha o chefe é sempre <strong>Nv. 80–90</strong> com vida multiplicada. Apenas ao capturar, a vida volta ao normal e o nível é <strong>80–90</strong> se o líder for &gt; Nv. 70 (ou reduzido ao nível do líder se ≤ Nv. 70).
                </p>

                <button
                  onClick={handleAddRaidPoolEntry}
                  className="w-full py-2 rounded-xl bg-fuchsia-600/30 hover:bg-fuchsia-600/50 border border-fuchsia-500/50 text-fuchsia-200 text-xs font-black flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-4 h-4" /> Adicionar à Lista Personalizada
                </button>
              </div>
            </div>

            {/* Draft Pool List */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-300 uppercase">
                  Lista Personalizada ({raidDraftPool.length}) • Dynamax: {draftDynamaxCount}/{MAX_DYNAMAX_PER_POOL}
                </h4>
              </div>
              {raidDraftPool.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4 border border-dashed border-slate-800 rounded-xl">
                  Nenhum chefe personalizado adicionado. Enquanto vazio, o jogo usa a rotação diária automática (2 Dynamax + 4 Titãs).
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {raidDraftPool.map((entry, idx) => (
                    <div key={`${entry.speciesId}_${idx}`} className="flex items-center justify-between bg-slate-900 border border-slate-800 p-2.5 rounded-xl gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={getRaidEntrySpriteUrl(entry.speciesId, entry.isMega, entry.megaFormId, 'modern', false, entry.isDynamax)}
                          alt={entry.speciesName}
                          data-pokemon-sprite="true"
                          referrerPolicy="no-referrer"
                          className={`w-9 h-9 object-contain ${entry.isDynamax ? 'dynamax-sprite-effect scale-110' : 'titan-sprite-effect'}`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {entry.speciesName}{' '}
                            {entry.isDynamax ? (
                              <span className="text-[9px] text-rose-300 font-black">[DYNAMAX]</span>
                            ) : (
                              <span className="text-[9px] text-amber-300 font-black">[TITÃ]</span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            HP {entry.hpMultiplier}x • ATK {entry.atkMultiplier}x • Cooldown {entry.cooldownMinutes}m
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setRaidDraftPool((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 rounded-lg bg-red-950/50 text-red-400 hover:bg-red-900/60 border border-red-800/40"
                        title="Remover da rotação"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={handleSaveRaidSchedule}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white text-xs font-black"
                >
                  💾 Publicar Rotação de Reides
                </button>
                <button
                  onClick={handleResetRaidScheduleToAuto}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                >
                  Resetar Tudo (Auto Diária)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
