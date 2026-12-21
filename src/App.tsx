import React, { useState, useEffect } from 'react';
import { StarterSelectModal } from './components/StarterSelectModal';
import { MainMenu } from './components/MainMenu';
import { BattleView } from './components/BattleView';
import { ShopView } from './components/ShopView';
import { BagView } from './components/BagView';
import { TeamView } from './components/TeamView';
import { EvolutionModal } from './components/EvolutionModal';
import { SaveModal } from './components/SaveModal';
import { PokedexView } from './components/PokedexView';
import { IncenseNotification } from './components/IncenseNotification';

// Multiplayer & Social Modals / Views
import { AuthModal } from './components/AuthModal';
import { FriendsAndGiftsModal } from './components/FriendsAndGiftsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { TradeView } from './components/TradeView';
import { MultiplayerPvPView } from './components/MultiplayerPvPView';
import { BattlePassModal } from './components/BattlePassModal';
import { MissionsModal, DEFAULT_MISSIONS } from './components/MissionsModal';
import { SettingsModal } from './components/SettingsModal';
import { RaidView } from './components/RaidView';

import {
  PokemonBaseData,
  PokemonInstance,
  UserSaveData,
  BiomeType,
  GameEvent,
  BroadcastEncounter,
  GameMission,
  RaidDailyConfig,
  RaidLockedRoll,
  formatPokedexId,
} from './types/pokemon';
import {
  createPokemonInstance,
  normalizePokemonInstance,
  ensureUniquePokemonInstances,
  stripRemovedPokemon,
  stripRemovedDexIds,
} from './utils/pokemonCalc';
import { generateWildEncounter } from './utils/encounterGenerator';
import { fetchPokemonData } from './utils/apiFetcher';
import { STARTERS_AND_POKEMON_DATABASE } from './data/startersAndPokemon';
import { getNextBiome } from './data/environments';
import { soundEngine } from './utils/soundEngine';
import { SpriteStyle, SpriteStyleProvider } from './utils/spriteStyle';
import {
  onAuthChange,
  getUserCloudData,
  syncUserToCloud,
  checkIsAdmin,
  subscribeToEvents,
  subscribeToBroadcastEncounter,
  updateUserPresence,
  deleteUserPresence,
  maybeRunAutoFirestoreCleanup,
  subscribeMissions,
  subscribeRaidConfig,
  saveUserRaidState,
  fetchBattlePassVersion,
  DEFAULT_BATTLE_PASS_VERSION,
  UserCloudData,
} from './utils/firebase';

const SAVE_KEY = 'POKEMON_ARENA_SAVE_V2';

export default function App() {
  // Game state
  const [currentView, setCurrentView] = useState<
    | 'starter_select'
    | 'main'
    | 'grass'
    | 'shop'
    | 'bag'
    | 'team'
    | 'save'
    | 'pokedex'
    | 'pvp'
    | 'trade'
    | 'raids'
  >('starter_select');

  const [playerTeam, setPlayerTeam] = useState<PokemonInstance[]>([]);
  const [pcBox, setPcBox] = useState<PokemonInstance[]>([]);
  const [pokedollars, setPokedollars] = useState<number>(1000);
  const [userInventory, setUserInventory] = useState<Record<string, number>>({
    poke_ball: 5,
    potion: 3,
  });
  const [activeIncense, setActiveIncense] = useState<string | null>(null);
  const [incenseTimers, setIncenseTimers] = useState<Record<string, number>>({});
  const [battlesWon, setBattlesWon] = useState<number>(0);
  const [pokemonCaught, setPokemonCaught] = useState<number>(1);
  const [pokedexSeen, setPokedexSeen] = useState<number[]>([]);
  const [pokedexCaught, setPokedexCaught] = useState<number[]>([]);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  // Rotating Biomes (25 battles per rotation), Tera Orb and Event States
  const [currentBiome, setCurrentBiome] = useState<BiomeType>('forest');
  const [battleCountInBiome, setBattleCountInBiome] = useState<number>(0);
  const [battlesPerRotation, setBattlesPerRotation] = useState<number>(25);
  const [teraOrbCharged, setTeraOrbCharged] = useState<boolean>(true);
  const [eventsList, setEventsList] = useState<GameEvent[]>([]);
  const [broadcastEncounter, setBroadcastEncounter] = useState<BroadcastEncounter | null>(null);
  const [consumedBroadcastNumber, setConsumedBroadcastNumber] = useState<number | null>(null);
  const [raidConfig, setRaidConfig] = useState<RaidDailyConfig | null>(null);
  const [raidCooldownUntil, setRaidCooldownUntil] = useState<number>(0);
  const [lockedRaidRoll, setLockedRaidRoll] = useState<RaidLockedRoll | null>(null);

  // Active battle state
  const [wildPokemon, setWildPokemon] = useState<PokemonInstance | null>(null);

  // Evolution queue
  const [evolvingTarget, setEvolvingTarget] = useState<{ source: 'team' | 'box'; index: number; returnView: 'main' | 'team' } | null>(null);

  // Sound state
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Multiplayer Modals & Auth State
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userCloudProfile, setUserCloudProfile] = useState<UserCloudData | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isBattlePassOpen, setIsBattlePassOpen] = useState(false);
  const [isMissionsOpen, setIsMissionsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Battle Pass & Missions State
  const [battlePassVersion, setBattlePassVersion] = useState<string>(DEFAULT_BATTLE_PASS_VERSION);
  const [battlePassXp, setBattlePassXp] = useState<number>(0);
  const [claimedBattlePassTiers, setClaimedBattlePassTiers] = useState<number[]>([]);
  const [pendingBattlePassEncounters, setPendingBattlePassEncounters] = useState<PokemonInstance[]>([]);
  const [missionsList, setMissionsList] = useState<GameMission[]>([]);
  const [missionProgress, setMissionProgress] = useState<
    Record<string, { current: number; completed: boolean; claimed: boolean }>
  >({});

  // Theme State (Dark / Light)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('arena_theme') as 'dark' | 'light') || 'dark';
  });

  // Sprite Style State (Modern / Pixel)
  const [spriteStyle, setSpriteStyle] = useState<SpriteStyle>(() => {
    return (localStorage.getItem('arena_sprite_style') as SpriteStyle) || 'modern';
  });

  // Listen to Firebase Auth
  useEffect(() => {
    const unsubscribe = onAuthChange(async (user) => {
      setCurrentUser(user);
      if (user) {
        const adminStatus = checkIsAdmin(user.email);
        setIsAdmin(adminStatus);

        const [profile, activePassVersion] = await Promise.all([
          getUserCloudData(user.uid),
          fetchBattlePassVersion(),
        ]);
        setBattlePassVersion(activePassVersion);

        if (profile) {
          const isPassOutdated = profile.battlePassVersion !== activePassVersion;
          const nextBpXp = isPassOutdated ? 0 : typeof profile.battlePassXp === 'number' ? profile.battlePassXp : 0;
          const nextClaimed = isPassOutdated
            ? []
            : Array.isArray(profile.claimedBattlePassTiers)
            ? profile.claimedBattlePassTiers
            : [];
          const cleanTeamRes = stripRemovedPokemon(ensureUniquePokemonInstances(profile.team || []));
          const cleanBoxRes = stripRemovedPokemon(ensureUniquePokemonInstances(profile.pcBox || []));
          const rawPending = isPassOutdated
            ? []
            : Array.isArray(profile.pendingBattlePassEncounters)
            ? profile.pendingBattlePassEncounters
            : [];
          const cleanPendingRes = stripRemovedPokemon(rawPending);
          const cleanSeenRes = stripRemovedDexIds(profile.pokedexSeen || []);
          const cleanCaughtRes = stripRemovedDexIds(profile.pokedexCaught || []);
          const removedAnySpecial =
            cleanTeamRes.removedCount +
              cleanBoxRes.removedCount +
              cleanPendingRes.removedCount +
              cleanSeenRes.removedCount +
              cleanCaughtRes.removedCount >
            0;

          const safeProfile: UserCloudData = {
            ...profile,
            team: cleanTeamRes.cleaned,
            pcBox: cleanBoxRes.cleaned,
            pokedexSeen: cleanSeenRes.cleaned,
            pokedexCaught: cleanCaughtRes.cleaned,
            pokedexCount: cleanCaughtRes.cleaned.length,
            battlePassVersion: activePassVersion,
            battlePassXp: nextBpXp,
            claimedBattlePassTiers: nextClaimed,
            pendingBattlePassEncounters: cleanPendingRes.cleaned,
          };

          setUserCloudProfile(safeProfile);
          if (safeProfile.team.length > 0) setPlayerTeam(safeProfile.team);
          setPcBox(safeProfile.pcBox);
          if (safeProfile.inventory && Object.keys(safeProfile.inventory).length > 0) {
            setUserInventory(safeProfile.inventory);
          }
          setBattlePassXp(nextBpXp);
          setClaimedBattlePassTiers(nextClaimed);
          setPendingBattlePassEncounters(cleanPendingRes.cleaned);
          setPokedexSeen(cleanSeenRes.cleaned);
          setPokedexCaught(cleanCaughtRes.cleaned);
          if (safeProfile.raidCooldownUntil) {
            setRaidCooldownUntil((prev) => Math.max(prev, safeProfile.raidCooldownUntil || 0));
          }
          if (safeProfile.lockedRaidRoll !== undefined) {
            setLockedRaidRoll(safeProfile.lockedRaidRoll || null);
          }

          if (isPassOutdated || removedAnySpecial) {
            try {
              await syncUserToCloud(safeProfile);
            } catch {
              // ignore sync failure
            }
            try {
              const savedRaw = localStorage.getItem(SAVE_KEY);
              if (savedRaw) {
                const parsedSave: UserSaveData = JSON.parse(savedRaw);
                parsedSave.party = safeProfile.team;
                parsedSave.pcBox = safeProfile.pcBox;
                parsedSave.pokedexSeen = safeProfile.pokedexSeen;
                parsedSave.pokedexCaught = safeProfile.pokedexCaught;
                parsedSave.battlePassVersion = activePassVersion;
                if (isPassOutdated) {
                  parsedSave.battlePassXp = 0;
                  parsedSave.claimedBattlePassTiers = [];
                  parsedSave.pendingBattlePassEncounters = [];
                } else {
                  parsedSave.pendingBattlePassEncounters = cleanPendingRes.cleaned;
                }
                localStorage.setItem(SAVE_KEY, JSON.stringify(parsedSave));
              }
            } catch {
              // ignore localStorage failure
            }
          }
        } else {
          // Initialize user profile in Firestore
          const newProfile: UserCloudData = {
            uid: user.uid,
            email: user.email || '',
            nickname: user.displayName || user.email?.split('@')[0] || 'Treinador',
            avatar: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',
            money: pokedollars,
            team: playerTeam,
            pcBox: [],
            inventory: userInventory,
            pokedexCaught: pokedexCaught,
            pokedexSeen: pokedexSeen,
            pokedexCount: pokedexCaught.length,
            wins: battlesWon,
            losses: 0,
            elo: 1000,
            winStreak: 0,
            battlePassVersion: activePassVersion,
            battlePassXp: 0,
            claimedBattlePassTiers: [],
            pendingBattlePassEncounters: [],
            isAdmin: adminStatus,
            createdAt: new Date().toISOString(),
            lastLogin: new Date().toISOString(),
          };
          await syncUserToCloud(newProfile);
          setUserCloudProfile(newProfile);
        }
      } else {
        setUserCloudProfile(null);
        setIsAdmin(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Sync state changes to cloud whenever player team or stats change (debounced to cut write quota)
  useEffect(() => {
    if (!currentUser || !userCloudProfile) return;
    const timer = setTimeout(() => {
      const updatedProfile: UserCloudData = {
        ...userCloudProfile,
        money: pokedollars,
        team: playerTeam,
        pokedexCount: pokedexCaught.length,
        wins: battlesWon,
        isAdmin,
        updatedAt: new Date().toISOString(),
      };
      setUserCloudProfile(updatedProfile);
      syncUserToCloud(updatedProfile);
    }, 1500);
    return () => clearTimeout(timer);
  }, [playerTeam, pokedollars, battlesWon, pokedexCaught.length]);

  // Automatic background Firebase sweeper (runs globally at most once every 30 min across all players)
  useEffect(() => {
    if (!currentUser) return;
    maybeRunAutoFirestoreCleanup().catch(() => {});
    const interval = setInterval(() => {
      maybeRunAutoFirestoreCleanup().catch(() => {});
    }, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [currentUser]);

  // Active incense countdown timer tick (decrements remaining seconds)
  useEffect(() => {
    if (!activeIncense) return;

    const interval = setInterval(() => {
      setIncenseTimers((prev) => {
        const currentRem = prev[activeIncense] ?? 1800;
        if (currentRem <= 1) {
          setActiveIncense(null);
          soundEngine.playFaint();
          return { ...prev, [activeIncense]: 0 };
        }
        return { ...prev, [activeIncense]: currentRem - 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeIncense]);

  // Theme Toggle Effect
  useEffect(() => {
    localStorage.setItem('arena_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light-mode');
    } else {
      document.documentElement.classList.remove('light-mode');
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('arena_sprite_style', spriteStyle);
    if (spriteStyle === 'pixel') {
      document.documentElement.classList.add('pixel-sprites');
    } else {
      document.documentElement.classList.remove('pixel-sprites');
    }
  }, [spriteStyle]);

  // Online Presence Heartbeat (Every 90s to minimize Firestore writes; cleans up on exit)
  useEffect(() => {
    if (!currentUser && !userCloudProfile) return;
    const uid = userCloudProfile?.uid || currentUser?.uid;
    const nickname = userCloudProfile?.nickname || currentUser?.displayName || 'Treinador';
    const email = userCloudProfile?.email || currentUser?.email;

    if (!uid) return;
    updateUserPresence({ uid, nickname, email });

    const interval = setInterval(() => {
      updateUserPresence({ uid, nickname, email });
    }, 90000);

    const handlePageHide = () => {
      deleteUserPresence(uid);
    };
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      clearInterval(interval);
      window.removeEventListener('pagehide', handlePageHide);
      deleteUserPresence(uid);
    };
  }, [currentUser, userCloudProfile?.uid, userCloudProfile?.nickname]);

  // Subscribe to Live Game Events, Broadcast Encounters, and Missions
  useEffect(() => {
    const unsubEvents = subscribeToEvents((events) => {
      setEventsList(events);
    });
    const unsubBroadcast = subscribeToBroadcastEncounter((bc) => {
      setBroadcastEncounter(bc);
    });
    const unsubMissions = subscribeMissions((missions) => {
      setMissionsList(missions);
    });
    const unsubRaids = subscribeRaidConfig((cfg) => {
      setRaidConfig(cfg);
    });
    return () => {
      unsubEvents();
      unsubBroadcast();
      unsubMissions();
      unsubRaids();
    };
  }, []);

  // Load saved game on startup
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) {
        const parsed: UserSaveData = JSON.parse(saved);
        if (parsed.party && parsed.party.length > 0) {
          const cleanParty = stripRemovedPokemon(ensureUniquePokemonInstances(parsed.party));
          const cleanBox = stripRemovedPokemon(ensureUniquePokemonInstances(parsed.pcBox || []));
          setPlayerTeam(cleanParty.cleaned);
          setPcBox(cleanBox.cleaned);
          parsed.party = cleanParty.cleaned;
          parsed.pcBox = cleanBox.cleaned;
          setPokedollars(parsed.pokedollars || 1000);
          setUserInventory(parsed.inventory || { poke_ball: 5, potion: 3 });
          setActiveIncense(parsed.activeIncense || null);
          setIncenseTimers(parsed.incenseTimers || {});
          setBattlesWon(parsed.battlesWon || 0);
          setPokemonCaught(parsed.pokemonCaught || cleanParty.cleaned.length);
          if (parsed.currentBiome) setCurrentBiome(parsed.currentBiome);
          if (typeof parsed.battleCountInBiome === 'number') setBattleCountInBiome(parsed.battleCountInBiome);
          if (typeof parsed.battlesPerRotation === 'number') setBattlesPerRotation(parsed.battlesPerRotation);
          else setBattlesPerRotation(25);
          if (typeof parsed.teraOrbCharged === 'boolean') setTeraOrbCharged(parsed.teraOrbCharged);

          if (parsed.battlePassVersion === DEFAULT_BATTLE_PASS_VERSION) {
            if (typeof parsed.battlePassXp === 'number') setBattlePassXp(parsed.battlePassXp);
            if (Array.isArray(parsed.claimedBattlePassTiers)) setClaimedBattlePassTiers(parsed.claimedBattlePassTiers);
            if (Array.isArray(parsed.pendingBattlePassEncounters)) {
              const cleanPending = stripRemovedPokemon(parsed.pendingBattlePassEncounters);
              setPendingBattlePassEncounters(cleanPending.cleaned);
              parsed.pendingBattlePassEncounters = cleanPending.cleaned;
            }
          } else {
            // Reset outdated Battle Pass progress from previous edition immediately
            setBattlePassVersion(DEFAULT_BATTLE_PASS_VERSION);
            setBattlePassXp(0);
            setClaimedBattlePassTiers([]);
            setPendingBattlePassEncounters([]);
            parsed.battlePassVersion = DEFAULT_BATTLE_PASS_VERSION;
            parsed.battlePassXp = 0;
            parsed.claimedBattlePassTiers = [];
            parsed.pendingBattlePassEncounters = [];
            localStorage.setItem(SAVE_KEY, JSON.stringify(parsed));
          }
          if (parsed.missionProgress) setMissionProgress(parsed.missionProgress);
          if (typeof parsed.raidCooldownUntil === 'number') setRaidCooldownUntil(parsed.raidCooldownUntil);
          if (parsed.lockedRaidRoll) setLockedRaidRoll(parsed.lockedRaidRoll);
          
          const partyPokedexIds = cleanParty.cleaned.map((p) => p.pokedexId);
          const initialSeen = stripRemovedDexIds(Array.from(new Set([...(parsed.pokedexSeen || []), ...partyPokedexIds]))).cleaned;
          const initialCaught = stripRemovedDexIds(Array.from(new Set([...(parsed.pokedexCaught || []), ...partyPokedexIds]))).cleaned;
          parsed.pokedexSeen = initialSeen;
          parsed.pokedexCaught = initialCaught;
          if (cleanParty.removedCount > 0 || cleanBox.removedCount > 0) {
            localStorage.setItem(SAVE_KEY, JSON.stringify(parsed));
          }

          setPokedexSeen(initialSeen);
          setPokedexCaught(initialCaught);
          setLastSavedAt(parsed.lastSavedAt || null);

          const savedConsumedBc = localStorage.getItem('CONSUMED_BROADCAST_NUM');
          if (savedConsumedBc) {
            setConsumedBroadcastNumber(Number(savedConsumedBc));
          }

          if (cleanParty.cleaned.length > 0) {
            setCurrentView('main');
          }
        }
      }
    } catch (e) {
      console.error('Failed to load save data:', e);
    }
  }, []);

  // Toggle Incense Handler
  const handleToggleIncense = (incenseId: string) => {
    if (activeIncense === incenseId) {
      // Pause/deactivate current incense (saves remaining time)
      setActiveIncense(null);
    } else {
      // Activate new incense (must have time left or consume 1 item)
      const currentTimer = incenseTimers[incenseId] ?? 0;
      if (currentTimer <= 0) {
        const qty = userInventory[incenseId] || 0;
        if (qty <= 0) {
          alert('Você não tem esse tipo de incenso na mochila. Compre na loja!');
          return;
        }
        // Deduct 1 item and set full 30 min duration (1800s)
        setUserInventory((prev) => ({ ...prev, [incenseId]: Math.max(0, qty - 1) }));
        setIncenseTimers((prev) => ({ ...prev, [incenseId]: 1800 }));
      }
      setActiveIncense(incenseId);
    }
  };

  // Mission progress helper
  const updateMissionGoal = (type: 'win_battles' | 'catch_pokemon' | 'super_effective', amount = 1) => {
    setMissionProgress((prev) => {
      const next = { ...prev };
      const allMissions = missionsList.length > 0 ? missionsList : DEFAULT_MISSIONS;
      for (const m of allMissions) {
        if (!m.active || m.targetType !== type) continue;
        const currentProg = next[m.id] || { current: 0, completed: false, claimed: false };
        if (currentProg.claimed) continue;
        const newCount = currentProg.current + amount;
        next[m.id] = {
          current: newCount,
          completed: newCount >= m.targetValue,
          claimed: false,
        };
      }
      return next;
    });
  };

  // Save game helper
  const handleSaveGame = () => {
    const timestamp = new Date().toISOString();
    const saveData: UserSaveData = {
      party: playerTeam,
      pcBox: pcBox,
      pokedollars,
      inventory: userInventory,
      activeIncense,
      incenseTimers,
      battlesWon,
      pokemonCaught,
      pokedexSeen,
      pokedexCaught,
      currentBiome,
      battleCountInBiome,
      battlesPerRotation,
      teraOrbCharged,
      battlePassVersion,
      battlePassXp,
      claimedBattlePassTiers,
      pendingBattlePassEncounters,
      missionProgress,
      raidCooldownUntil,
      lockedRaidRoll,
      lastSavedAt: timestamp,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    setLastSavedAt(timestamp);
  };

  const handleResetGame = () => {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem('CONSUMED_BROADCAST_NUM');
    setPlayerTeam([]);
    setPokedollars(1000);
    setUserInventory({ poke_ball: 5, potion: 3 });
    setBattlesWon(0);
    setPokemonCaught(0);
    setPokedexSeen([]);
    setPokedexCaught([]);
    setCurrentBiome('forest');
    setBattleCountInBiome(0);
    setBattlesPerRotation(25);
    setTeraOrbCharged(true);
    setBattlePassXp(0);
    setClaimedBattlePassTiers([]);
    setMissionProgress({});
    setRaidCooldownUntil(0);
    setLockedRaidRoll(null);
    setLastSavedAt(null);
    setCurrentView('starter_select');
  };

  // Starter Selection
  const handleSelectStarter = (baseData: PokemonBaseData) => {
    const randomLevel = Math.floor(Math.random() * 3) + 5; // Level 5, 6, or 7
    const starterInstance = createPokemonInstance(baseData, randomLevel);
    const newTeam = [starterInstance];
    setPlayerTeam(newTeam);
    setPokemonCaught(1);

    const newSeen = [baseData.id];
    const newCaught = [baseData.id];
    setPokedexSeen(newSeen);
    setPokedexCaught(newCaught);

    setCurrentView('main');

    // Auto save initial state
    setTimeout(() => {
      const timestamp = new Date().toISOString();
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          party: newTeam,
          pokedollars: 1000,
          inventory: { poke_ball: 5, potion: 3 },
          battlesWon: 0,
          pokemonCaught: 1,
          pokedexSeen: newSeen,
          pokedexCaught: newCaught,
          lastSavedAt: timestamp,
        })
      );
      setLastSavedAt(timestamp);
    }, 100);
  };


  // Generate Wild Pokemon and start battle
  const handleStartWildBattle = async () => {
    const lead = playerTeam[0];
    const baseLevel = lead ? lead.level : 1;

    // Check if an active global admin broadcast encounter is waiting
    if (
      broadcastEncounter &&
      broadcastEncounter.active &&
      broadcastEncounter.broadcastNumber !== consumedBroadcastNumber
    ) {
      const isTargeted =
        Array.isArray(broadcastEncounter.targetPlayerIds) &&
        broadcastEncounter.targetPlayerIds.length > 0;
      const uid = userCloudProfile?.uid || currentUser?.uid;
      const isForMe = !isTargeted || (uid && broadcastEncounter.targetPlayerIds!.includes(uid)) || isAdmin;

      if (isForMe) {
        let baseData =
          (await fetchPokemonData(broadcastEncounter.speciesId)) ||
          STARTERS_AND_POKEMON_DATABASE[broadcastEncounter.speciesId] ||
          STARTERS_AND_POKEMON_DATABASE[25];

        const broadcastInstance = createPokemonInstance(
          baseData,
          broadcastEncounter.level,
          broadcastEncounter.isShiny
        );
        setConsumedBroadcastNumber(broadcastEncounter.broadcastNumber);
        localStorage.setItem('CONSUMED_BROADCAST_NUM', String(broadcastEncounter.broadcastNumber));

        if (!pokedexSeen.includes(broadcastInstance.pokedexId)) {
          setPokedexSeen((prev) => [...prev, broadcastInstance.pokedexId]);
        }

        setWildPokemon(broadcastInstance);
        setCurrentView('grass');
        return;
      }
    }

    const { wildInstance } = await generateWildEncounter(
      baseLevel,
      activeIncense,
      currentBiome,
      eventsList
    );

    // Track seen in pokedex
    if (!pokedexSeen.includes(wildInstance.pokedexId)) {
      setPokedexSeen((prev) => [...prev, wildInstance.pokedexId]);
    }

    setWildPokemon(wildInstance);
    setCurrentView('grass');
  };

  // Handle Win Battle
  const handleWinBattle = (finalTeam: PokemonInstance[], moneyGained: number, caughtPokemon?: PokemonInstance) => {
    const updatedPokedollars = pokedollars + moneyGained;
    const updatedBattlesWon = battlesWon + 1;
    const updatedCaughtCount = pokemonCaught + (caughtPokemon ? 1 : 0);

    // Battle Pass XP Gain: +100 per win, +50 bonus if caught
    const bpXpEarned = 100 + (caughtPokemon ? 50 : 0);
    const updatedBpXp = battlePassXp + bpXpEarned;
    setBattlePassXp(updatedBpXp);

    // Update Missions progress
    updateMissionGoal('win_battles', 1);
    if (caughtPokemon) {
      updateMissionGoal('catch_pokemon', 1);
    }

    // Biome rotation check
    const newBiomeCount = battleCountInBiome + 1;
    let nextBiome = currentBiome;
    let nextCount = newBiomeCount;
    if (newBiomeCount >= battlesPerRotation) {
      nextBiome = getNextBiome(currentBiome);
      nextCount = 0;
      soundEngine.playLevelUp();
    }
    setCurrentBiome(nextBiome);
    setBattleCountInBiome(nextCount);

    setPokedollars(updatedPokedollars);
    setBattlesWon(updatedBattlesWon);

    let updatedTeam = [...finalTeam];
    let updatedBox = [...pcBox];
    let newSeen = [...pokedexSeen];
    let newCaught = [...pokedexCaught];

    if (caughtPokemon) {
      if (updatedTeam.length < 6) {
        updatedTeam.push(caughtPokemon);
      } else {
        updatedBox.push(caughtPokemon);
        setPcBox(updatedBox);
      }
      setPokemonCaught(updatedCaughtCount);
      if (!newSeen.includes(caughtPokemon.pokedexId)) newSeen.push(caughtPokemon.pokedexId);
      if (!newCaught.includes(caughtPokemon.pokedexId)) newCaught.push(caughtPokemon.pokedexId);
      setPokedexSeen(newSeen);
      setPokedexCaught(newCaught);
    }

    setPlayerTeam(updatedTeam);

    if (userCloudProfile) {
      const updatedProfile: UserCloudData = {
        ...userCloudProfile,
        money: updatedPokedollars,
        team: updatedTeam,
        pcBox: updatedBox,
        wins: updatedBattlesWon,
        pokedexCount: newCaught.length,
        pokedexCaught: newCaught,
        pokedexSeen: newSeen,
        battlePassXp: updatedBpXp,
        claimedBattlePassTiers,
        missionProgress,
      };
      setUserCloudProfile(updatedProfile);
      syncUserToCloud(updatedProfile);
    }

    // Check for evolution in team (skip Pokémon whose evolution the player already declined!)
    const evolvableIndex = updatedTeam.findIndex(
      (p) =>
        p.evolution &&
        p.evolution.minLevel &&
        p.level >= p.evolution.minLevel &&
        p.evolutionDeclinedTargetId !== p.evolution.targetId
    );

    if (evolvableIndex !== -1) {
      setEvolvingTarget({ source: 'team', index: evolvableIndex, returnView: 'main' });
    } else {
      setCurrentView('main');
    }

    // Persist save data immediately with latest state
    const timestamp = new Date().toISOString();
    const saveData: UserSaveData = {
      party: updatedTeam,
      pokedollars: updatedPokedollars,
      inventory: userInventory,
      battlesWon: updatedBattlesWon,
      pokemonCaught: updatedCaughtCount,
      pokedexSeen: newSeen,
      pokedexCaught: newCaught,
      currentBiome: nextBiome,
      battleCountInBiome: nextCount,
      battlesPerRotation,
      teraOrbCharged,
      battlePassVersion,
      battlePassXp: updatedBpXp,
      claimedBattlePassTiers,
      pendingBattlePassEncounters,
      missionProgress,
      lastSavedAt: timestamp,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    setLastSavedAt(timestamp);
  };

  // Claim Battle Pass Tier Handler
  const handleClaimBattlePassTier = (
    tierNum: number,
    rewards: {
      items?: Record<string, number>;
      money?: number;
      encounterInstance?: PokemonInstance;
      grantKeyStoneIfMissing?: boolean;
    }
  ) => {
    const nextClaimed = [...claimedBattlePassTiers, tierNum];
    setClaimedBattlePassTiers(nextClaimed);

    let nextMoney = pokedollars;
    if (rewards.money) {
      nextMoney += rewards.money;
      setPokedollars(nextMoney);
    }

    let nextInventory = { ...userInventory };
    if (rewards.items) {
      for (const [k, q] of Object.entries(rewards.items)) {
        nextInventory[k] = (nextInventory[k] || 0) + q;
      }
    }
    if (rewards.grantKeyStoneIfMissing && !(nextInventory['key_stone'] > 0)) {
      nextInventory['key_stone'] = 1;
    }
    if (rewards.items || rewards.grantKeyStoneIfMissing) {
      setUserInventory(nextInventory);
    }

    let nextPendingEncounters = [...pendingBattlePassEncounters];
    if (rewards.encounterInstance) {
      nextPendingEncounters.push(rewards.encounterInstance);
      setPendingBattlePassEncounters(nextPendingEncounters);
    }

    if (userCloudProfile) {
      const updatedProfile: UserCloudData = {
        ...userCloudProfile,
        money: nextMoney,
        inventory: nextInventory,
        claimedBattlePassTiers: nextClaimed,
        pendingBattlePassEncounters: nextPendingEncounters,
      };
      setUserCloudProfile(updatedProfile);
      syncUserToCloud(updatedProfile);
    }

    const timestamp = new Date().toISOString();
    const saveData: UserSaveData = {
      party: playerTeam,
      pcBox,
      pokedollars: nextMoney,
      inventory: nextInventory,
      activeIncense,
      incenseTimers,
      battlesWon,
      pokemonCaught,
      pokedexSeen,
      pokedexCaught,
      currentBiome,
      battleCountInBiome,
      battlesPerRotation,
      teraOrbCharged,
      battlePassVersion,
      battlePassXp,
      claimedBattlePassTiers: nextClaimed,
      pendingBattlePassEncounters: nextPendingEncounters,
      missionProgress,
      raidCooldownUntil,
      lockedRaidRoll,
      lastSavedAt: timestamp,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    setLastSavedAt(timestamp);
  };

  // Launch a single pending Battle Pass encounter
  const handleLaunchBattlePassEncounter = (index: number) => {
    const target = pendingBattlePassEncounters[index];
    if (!target) return;

    const nextPending = pendingBattlePassEncounters.filter((_, i) => i !== index);
    setPendingBattlePassEncounters(nextPending);

    if (userCloudProfile) {
      const updatedProfile: UserCloudData = {
        ...userCloudProfile,
        pendingBattlePassEncounters: nextPending,
      };
      setUserCloudProfile(updatedProfile);
      syncUserToCloud(updatedProfile);
    }

    const timestamp = new Date().toISOString();
    const saveData: UserSaveData = {
      party: playerTeam,
      pcBox,
      pokedollars,
      inventory: userInventory,
      activeIncense,
      incenseTimers,
      battlesWon,
      pokemonCaught,
      pokedexSeen,
      pokedexCaught,
      currentBiome,
      battleCountInBiome,
      battlesPerRotation,
      teraOrbCharged,
      battlePassVersion,
      battlePassXp,
      claimedBattlePassTiers,
      pendingBattlePassEncounters: nextPending,
      missionProgress,
      raidCooldownUntil,
      lockedRaidRoll,
      lastSavedAt: timestamp,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    setLastSavedAt(timestamp);

    setIsBattlePassOpen(false);
    setWildPokemon(target);
    setCurrentView('grass');
  };

  // Apply full profile updates (used by Admin, Friends & Auth modals so inventory/pcBox/pokedex never get dropped)
  const applyFullProfileUpdate = (updated: UserCloudData) => {
    setUserCloudProfile(updated);
    const nextTeam = updated.team ? ensureUniquePokemonInstances(updated.team) : playerTeam;
    const nextBox = updated.pcBox ? ensureUniquePokemonInstances(updated.pcBox) : pcBox;
    const nextMoney = typeof updated.money === 'number' ? updated.money : pokedollars;
    const nextInventory = updated.inventory ? { ...updated.inventory } : userInventory;
    const nextCaught = Array.isArray(updated.pokedexCaught) ? updated.pokedexCaught : pokedexCaught;
    const nextSeen = Array.isArray(updated.pokedexSeen) ? updated.pokedexSeen : pokedexSeen;
    const nextPending = Array.isArray(updated.pendingBattlePassEncounters)
      ? updated.pendingBattlePassEncounters
      : pendingBattlePassEncounters;
    const nextBpVersion = updated.battlePassVersion || battlePassVersion;
    const nextBpXp = typeof updated.battlePassXp === 'number' ? updated.battlePassXp : battlePassXp;
    const nextClaimed = Array.isArray(updated.claimedBattlePassTiers)
      ? updated.claimedBattlePassTiers
      : claimedBattlePassTiers;

    if (updated.team) setPlayerTeam(nextTeam);
    if (updated.pcBox) setPcBox(nextBox);
    if (typeof updated.money === 'number') setPokedollars(nextMoney);
    if (updated.inventory) setUserInventory(nextInventory);
    if (Array.isArray(updated.pokedexCaught)) setPokedexCaught(nextCaught);
    if (Array.isArray(updated.pokedexSeen)) setPokedexSeen(nextSeen);
    if (updated.battlePassVersion) setBattlePassVersion(nextBpVersion);
    if (typeof updated.battlePassXp === 'number') setBattlePassXp(nextBpXp);
    if (Array.isArray(updated.claimedBattlePassTiers)) setClaimedBattlePassTiers(nextClaimed);
    if (Array.isArray(updated.pendingBattlePassEncounters)) setPendingBattlePassEncounters(nextPending);

    const timestamp = new Date().toISOString();
    const saveData: UserSaveData = {
      party: nextTeam,
      pcBox: nextBox,
      pokedollars: nextMoney,
      inventory: nextInventory,
      activeIncense,
      incenseTimers,
      battlesWon,
      pokemonCaught,
      pokedexSeen: nextSeen,
      pokedexCaught: nextCaught,
      currentBiome,
      battleCountInBiome,
      battlesPerRotation,
      teraOrbCharged,
      battlePassVersion: nextBpVersion,
      battlePassXp: nextBpXp,
      claimedBattlePassTiers: nextClaimed,
      pendingBattlePassEncounters: nextPending,
      missionProgress,
      raidCooldownUntil,
      lockedRaidRoll,
      lastSavedAt: timestamp,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    setLastSavedAt(timestamp);
  };

  // Claim Mission Handler
  const handleClaimMission = (
    mission: GameMission,
    rewards: {
      xp?: number;
      balls?: Record<string, number>;
      money?: number;
      pokemonInstance?: PokemonInstance;
    }
  ) => {
    const nextProgress = {
      ...missionProgress,
      [mission.id]: {
        ...(missionProgress[mission.id] || { current: mission.targetValue, completed: true }),
        claimed: true,
      },
    };
    setMissionProgress(nextProgress);

    let nextBpXp = battlePassXp;
    if (rewards.xp) {
      nextBpXp += rewards.xp;
      setBattlePassXp(nextBpXp);
    }

    let nextMoney = pokedollars;
    if (rewards.money) {
      nextMoney += rewards.money;
      setPokedollars(nextMoney);
    }

    let nextInventory = { ...userInventory };
    if (rewards.balls) {
      for (const [k, q] of Object.entries(rewards.balls)) {
        nextInventory[k] = (nextInventory[k] || 0) + q;
      }
      setUserInventory(nextInventory);
    }

    let nextTeam = [...playerTeam];
    let nextBox = [...pcBox];
    let nextCaught = [...pokedexCaught];
    let nextSeen = [...pokedexSeen];

    if (rewards.pokemonInstance) {
      const pkmn = rewards.pokemonInstance;
      if (nextTeam.length < 6) {
        nextTeam.push(pkmn);
        setPlayerTeam(nextTeam);
      } else {
        nextBox.push(pkmn);
        setPcBox(nextBox);
      }
      if (!nextCaught.includes(pkmn.pokedexId)) nextCaught.push(pkmn.pokedexId);
      if (!nextSeen.includes(pkmn.pokedexId)) nextSeen.push(pkmn.pokedexId);
      setPokedexCaught(nextCaught);
      setPokedexSeen(nextSeen);
    }

    if (userCloudProfile) {
      const updatedProfile: UserCloudData = {
        ...userCloudProfile,
        money: nextMoney,
        inventory: nextInventory,
        team: nextTeam,
        pcBox: nextBox,
        battlePassXp: nextBpXp,
        missionProgress: nextProgress,
      };
      setUserCloudProfile(updatedProfile);
      syncUserToCloud(updatedProfile);
    }

    handleSaveGame();
  };

  const handleCompleteEvolution = (evolvedPokemon: PokemonInstance) => {
    if (!evolvingTarget) return;

    const updatedTeam = [...playerTeam];
    const updatedBox = [...pcBox];

    if (evolvingTarget.source === 'team') {
      updatedTeam[evolvingTarget.index] = evolvedPokemon;
      setPlayerTeam(updatedTeam);
    } else {
      updatedBox[evolvingTarget.index] = evolvedPokemon;
      setPcBox(updatedBox);
    }

    const newSeen = Array.from(new Set([...pokedexSeen, evolvedPokemon.pokedexId]));
    const newCaught = Array.from(new Set([...pokedexCaught, evolvedPokemon.pokedexId]));
    setPokedexSeen(newSeen);
    setPokedexCaught(newCaught);

    const nextView = evolvingTarget.returnView;
    setEvolvingTarget(null);
    setCurrentView(nextView);

    if (userCloudProfile) {
      const updatedProfile: UserCloudData = {
        ...userCloudProfile,
        team: updatedTeam,
        pcBox: updatedBox,
        pokedexSeen: newSeen,
        pokedexCaught: newCaught,
        pokedexCount: newCaught.length,
      };
      setUserCloudProfile(updatedProfile);
      syncUserToCloud(updatedProfile);
    }

    const timestamp = new Date().toISOString();
    const saveData: UserSaveData = {
      party: updatedTeam,
      pcBox: updatedBox,
      pokedollars,
      inventory: userInventory,
      battlesWon,
      pokemonCaught,
      pokedexSeen: newSeen,
      pokedexCaught: newCaught,
      battlePassVersion,
      battlePassXp,
      claimedBattlePassTiers,
      pendingBattlePassEncounters,
      missionProgress,
      raidCooldownUntil,
      lockedRaidRoll,
      lastSavedAt: timestamp,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    setLastSavedAt(timestamp);
  };

  const handleCancelEvolution = () => {
    if (evolvingTarget) {
      const updatedTeam = [...playerTeam];
      const updatedBox = [...pcBox];

      if (evolvingTarget.source === 'team' && updatedTeam[evolvingTarget.index]) {
        const p = updatedTeam[evolvingTarget.index];
        updatedTeam[evolvingTarget.index] = {
          ...p,
          evolutionDeclinedTargetId: p.evolution?.targetId,
        };
        setPlayerTeam(updatedTeam);
      } else if (evolvingTarget.source === 'box' && updatedBox[evolvingTarget.index]) {
        const p = updatedBox[evolvingTarget.index];
        updatedBox[evolvingTarget.index] = {
          ...p,
          evolutionDeclinedTargetId: p.evolution?.targetId,
        };
        setPcBox(updatedBox);
      }

      if (userCloudProfile) {
        const updatedProfile: UserCloudData = {
          ...userCloudProfile,
          team: updatedTeam,
          pcBox: updatedBox,
        };
        setUserCloudProfile(updatedProfile);
        syncUserToCloud(updatedProfile);
      }

      const timestamp = new Date().toISOString();
      const saveData: UserSaveData = {
        party: updatedTeam,
        pcBox: updatedBox,
        pokedollars,
        inventory: userInventory,
        battlesWon,
        pokemonCaught,
        pokedexSeen,
        pokedexCaught,
        battlePassVersion,
        battlePassXp,
        claimedBattlePassTiers,
        pendingBattlePassEncounters,
        missionProgress,
        raidCooldownUntil,
        lockedRaidRoll,
        lastSavedAt: timestamp,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
      setLastSavedAt(timestamp);

      const nextView = evolvingTarget.returnView;
      setEvolvingTarget(null);
      setCurrentView(nextView);
      return;
    }

    setEvolvingTarget(null);
    setCurrentView('main');
  };

  // Navigation router
  const leadPokemon = playerTeam[0];

  const effectiveCloudProfile: UserCloudData = userCloudProfile || {
    uid: currentUser?.uid || 'guest_' + (currentUser?.uid || 'local_player'),
    email: currentUser?.email || 'guest@arena.local',
    nickname: currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Treinador',
    avatar: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',
    money: pokedollars,
    isAdmin: isAdmin,
    elo: 1000,
    wins: battlesWon,
    losses: 0,
    winStreak: 0,
    team: playerTeam,
    pcBox: pcBox,
    inventory: userInventory,
    pokedexCaught: pokedexCaught,
    pokedexSeen: pokedexSeen,
    pokedexCount: pokedexCaught.length,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString(),
  };

  return (
    <SpriteStyleProvider value={{ spriteStyle, setSpriteStyle }}>
    <div className={`min-h-screen bg-slate-950 text-slate-100 font-sans antialiased ${theme === 'light' ? 'light-mode' : ''} ${spriteStyle === 'pixel' ? 'pixel-sprites' : ''}`}>
      
      {/* Starter Select Screen */}
      {currentView === 'starter_select' && (
        <StarterSelectModal onSelectStarter={handleSelectStarter} />
      )}

      {/* Main Menu Dashboard */}
      {currentView === 'main' && leadPokemon && (
        <MainMenu
          leadPokemon={leadPokemon}
          pokedollars={pokedollars}
          soundEnabled={soundEnabled}
          activeIncense={activeIncense}
          currentUser={currentUser}
          userCloudProfile={userCloudProfile}
          isAdmin={isAdmin}
          currentBiome={currentBiome}
          battleCountInBiome={battleCountInBiome}
          battlesPerRotation={battlesPerRotation}
          teraOrbCharged={teraOrbCharged}
          eventsList={eventsList}
          onRechargeTeraOrb={() => {
            setTeraOrbCharged(true);
            handleSaveGame();
          }}
          onChangeBiome={(newBiome) => {
            setCurrentBiome(newBiome);
            setBattleCountInBiome(0);
            handleSaveGame();
          }}
          onToggleSound={() => setSoundEnabled(soundEngine.toggleSound())}
          onNavigate={(view) => {
            if (view === 'grass') {
              handleStartWildBattle();
            } else {
              setCurrentView(view);
            }
          }}
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenFriends={() => setIsFriendsOpen(true)}
          onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
          onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
          onOpenBattlePass={() => setIsBattlePassOpen(true)}
          onOpenMissions={() => setIsMissionsOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          battlesWon={battlesWon}
          pokemonCaught={pokemonCaught}
        />
      )}

      {/* Battle View */}
      {currentView === 'grass' && wildPokemon && leadPokemon && (
        <BattleView
          playerTeam={playerTeam}
          wildPokemon={wildPokemon}
          userInventory={userInventory}
          currentBiome={currentBiome}
          teraOrbCharged={teraOrbCharged}
          activeEvents={eventsList}
          onUseTeraOrb={() => {
            setTeraOrbCharged(false);
            handleSaveGame();
          }}
          onUpdateTeam={setPlayerTeam}
          onUpdateInventory={setUserInventory}
          onWinBattle={handleWinBattle}
          onRunAway={() => setCurrentView('main')}
        />
      )}

      {/* PvP Multiplayer Battle View */}
      {currentView === 'pvp' && (
        <MultiplayerPvPView
          userCloudProfile={effectiveCloudProfile}
          userInventory={userInventory}
          onUpdateProfile={(updated) => {
            setUserCloudProfile(updated);
            setPokedollars(updated.money);
            setPlayerTeam(updated.team);
            if (updated.pcBox) setPcBox(updated.pcBox);
          }}
          onBack={() => setCurrentView('main')}
        />
      )}

      {/* Trade View */}
      {currentView === 'trade' && (
        <TradeView
          userCloudProfile={effectiveCloudProfile}
          onUpdateProfile={(updated) => {
            setUserCloudProfile(updated);
            setPlayerTeam(updated.team);
            if (updated.pcBox) setPcBox(updated.pcBox);
          }}
          onBack={() => setCurrentView('main')}
        />
      )}

      {/* Cooperative Raids & Mega Stone Forge View */}
      {currentView === 'raids' && (
        <RaidView
          userCloudProfile={effectiveCloudProfile}
          playerTeam={playerTeam}
          pcBox={pcBox}
          userInventory={userInventory}
          pokedollars={pokedollars}
          raidConfig={raidConfig}
          raidCooldownUntil={raidCooldownUntil}
          lockedRaidRoll={lockedRaidRoll}
          isAdmin={isAdmin}
          onUpdateTeamAndBox={(newTeam, newBox) => {
            setPlayerTeam(newTeam);
            setPcBox(newBox);
            if (userCloudProfile) {
              const updated = { ...userCloudProfile, team: newTeam, pcBox: newBox };
              setUserCloudProfile(updated);
              syncUserToCloud(updated);
            }
            handleSaveGame();
          }}
          onUpdateInventory={(inv) => {
            setUserInventory(inv);
            if (userCloudProfile) {
              const updated = { ...userCloudProfile, inventory: inv };
              setUserCloudProfile(updated);
              syncUserToCloud(updated);
            }
            handleSaveGame();
          }}
          onRaidRewardClaimed={({ moneyGain, xpGain, updatedInventory, capturedPokemon, cooldownUntil, clearLock }) => {
            const nextMoney = pokedollars + moneyGain;
            const nextXp = battlePassXp + xpGain;
            setPokedollars(nextMoney);
            setBattlePassXp(nextXp);
            setUserInventory(updatedInventory);

            let nextTeam = playerTeam;
            let nextBox = pcBox;
            let nextCaught = pokedexCaught;
            let nextSeen = pokedexSeen;
            let nextCaughtCount = pokemonCaught;

            if (capturedPokemon) {
              nextCaughtCount = pokemonCaught + 1;
              setPokemonCaught(nextCaughtCount);
              if (!pokedexSeen.includes(capturedPokemon.pokedexId)) {
                nextSeen = [...pokedexSeen, capturedPokemon.pokedexId];
                setPokedexSeen(nextSeen);
              }
              if (!pokedexCaught.includes(capturedPokemon.pokedexId)) {
                nextCaught = [...pokedexCaught, capturedPokemon.pokedexId];
                setPokedexCaught(nextCaught);
              }
              if (playerTeam.length < 6) {
                nextTeam = [...playerTeam, capturedPokemon];
                setPlayerTeam(nextTeam);
              } else {
                nextBox = [...pcBox, capturedPokemon];
                setPcBox(nextBox);
              }
            }

            if (typeof cooldownUntil === 'number') {
              setRaidCooldownUntil(cooldownUntil);
            }
            if (clearLock) {
              setLockedRaidRoll(null);
            }

            if (userCloudProfile) {
              const updatedProfile: UserCloudData = {
                ...userCloudProfile,
                money: nextMoney,
                battlePassXp: nextXp,
                inventory: updatedInventory,
                team: nextTeam,
                pcBox: nextBox,
                pokedexCaught: nextCaught,
                pokedexSeen: nextSeen,
                pokedexCount: nextCaught.length,
                raidCooldownUntil: typeof cooldownUntil === 'number' ? cooldownUntil : raidCooldownUntil,
                lockedRaidRoll: clearLock ? null : lockedRaidRoll,
              };
              setUserCloudProfile(updatedProfile);
              syncUserToCloud(updatedProfile);
            }
            handleSaveGame();
          }}
          onUpdateRaidLock={(lock) => {
            setLockedRaidRoll(lock);
            handleSaveGame();
          }}
          onResetCooldownAdmin={async () => {
            setRaidCooldownUntil(0);
            if (effectiveCloudProfile.uid) {
              await saveUserRaidState(effectiveCloudProfile.uid, { raidCooldownUntil: 0 });
            }
            handleSaveGame();
          }}
          onBack={() => setCurrentView('main')}
        />
      )}

      {/* Shop View */}
      {currentView === 'shop' && (
        <ShopView
          pokedollars={pokedollars}
          userInventory={userInventory}
          isAdmin={isAdmin}
          onBuyItem={(itemId, qty, cost) => {
            setPokedollars((prev) => prev - cost);
            setUserInventory((prev) => ({
              ...prev,
              [itemId]: (prev[itemId] || 0) + qty,
            }));
            handleSaveGame();
          }}
          onBack={() => setCurrentView('main')}
        />
      )}

      {/* Bag / Inventory View */}
      {currentView === 'bag' && (
        <BagView
          playerTeam={playerTeam}
          userInventory={userInventory}
          activeIncense={activeIncense}
          incenseTimers={incenseTimers}
          onToggleIncense={(incenseId) => {
            handleToggleIncense(incenseId);
            handleSaveGame();
          }}
          onUpdateTeam={(newTeam) => {
            setPlayerTeam(newTeam);
            handleSaveGame();
          }}
          onUpdateInventory={(newInv) => {
            setUserInventory(newInv);
            handleSaveGame();
          }}
          onBack={() => setCurrentView('main')}
        />
      )}

      {/* Team Management & PC Box View */}
      {currentView === 'team' && (
        <TeamView
          playerTeam={playerTeam}
          pcBox={pcBox}
          onUpdateTeamAndBox={(newTeam, newBox) => {
            setPlayerTeam(newTeam);
            setPcBox(newBox);
            if (userCloudProfile) {
              const updated = { ...userCloudProfile, team: newTeam, pcBox: newBox };
              setUserCloudProfile(updated);
              syncUserToCloud(updated);
            }
            handleSaveGame();
          }}
          onManualEvolve={(source, index) => {
            setEvolvingTarget({ source, index, returnView: 'team' });
          }}
          onBack={() => setCurrentView('main')}
        />
      )}

      {/* Save / Reset View */}
      {currentView === 'save' && (
        <SaveModal
          lastSavedAt={lastSavedAt}
          onSaveGame={handleSaveGame}
          onResetGame={handleResetGame}
          onBack={() => setCurrentView('main')}
        />
      )}

      {/* Pokédex View */}
      {currentView === 'pokedex' && (
        <PokedexView
          pokedexSeen={pokedexSeen}
          pokedexCaught={pokedexCaught}
          onBack={() => setCurrentView('main')}
        />
      )}

      {/* Evolution Modal Overlay */}
      {evolvingTarget &&
        (evolvingTarget.source === 'team' ? playerTeam[evolvingTarget.index] : pcBox[evolvingTarget.index]) && (
          <EvolutionModal
            pokemon={
              evolvingTarget.source === 'team'
                ? playerTeam[evolvingTarget.index]
                : pcBox[evolvingTarget.index]
            }
            onCompleteEvolution={handleCompleteEvolution}
            onCancelEvolution={handleCancelEvolution}
          />
        )}

      {/* Floating Incense Timer Notification (Always visible when active) */}
      <IncenseNotification
        activeIncenseId={activeIncense}
        remainingSeconds={activeIncense ? (incenseTimers[activeIncense] ?? 1800) : 0}
        onToggleDeactivate={() => {
          if (activeIncense) handleToggleIncense(activeIncense);
        }}
      />

      {/* Auth Modal */}
      {isAuthOpen && (
        <AuthModal
          currentUser={currentUser}
          userCloudProfile={userCloudProfile}
          onUpdateProfile={applyFullProfileUpdate}
          onClose={() => setIsAuthOpen(false)}
        />
      )}

      {/* Friends and Gifts Modal */}
      {isFriendsOpen && userCloudProfile && (
        <FriendsAndGiftsModal
          userCloudProfile={userCloudProfile}
          onUpdateProfile={applyFullProfileUpdate}
          onClose={() => setIsFriendsOpen(false)}
        />
      )}

      {/* Leaderboard Modal */}
      {isLeaderboardOpen && (
        <LeaderboardModal
          currentUid={userCloudProfile?.uid}
          onClose={() => setIsLeaderboardOpen(false)}
        />
      )}

      {/* Admin Panel Modal */}
      {isAdminPanelOpen && userCloudProfile && (
        <AdminPanelModal
          userCloudProfile={{
            ...userCloudProfile,
            team: playerTeam,
            pcBox,
            money: pokedollars,
            inventory: userInventory,
            pokedexCaught,
            pokedexSeen,
            battlePassVersion,
            battlePassXp,
            claimedBattlePassTiers,
            pendingBattlePassEncounters,
          }}
          onUpdateProfile={applyFullProfileUpdate}
          onClose={() => setIsAdminPanelOpen(false)}
        />
      )}

      {/* Battle Pass Modal */}
      {isBattlePassOpen && (
        <BattlePassModal
          currentXp={battlePassXp}
          claimedTiers={claimedBattlePassTiers}
          pendingEncounters={pendingBattlePassEncounters}
          hasKeyStone={(userInventory['key_stone'] || 0) > 0}
          onClaimTier={handleClaimBattlePassTier}
          onLaunchEncounter={handleLaunchBattlePassEncounter}
          onStartSpecialEncounter={(wildInstance) => {
            setIsBattlePassOpen(false);
            setWildPokemon(wildInstance);
            setCurrentView('grass');
          }}
          onClose={() => setIsBattlePassOpen(false)}
        />
      )}

      {/* Missions Modal */}
      {isMissionsOpen && (
        <MissionsModal
          missions={missionsList.length > 0 ? missionsList : DEFAULT_MISSIONS}
          missionProgress={missionProgress}
          onClaimMission={handleClaimMission}
          onStartSpecialEncounter={(instance) => {
            setIsMissionsOpen(false);
            setWildPokemon(instance);
            setCurrentView('grass');
          }}
          onClose={() => setIsMissionsOpen(false)}
        />
      )}

      {/* Settings Modal (Tema, Sprites & Áudio) */}
      {isSettingsOpen && (
        <SettingsModal
          theme={theme}
          onToggleTheme={(newTheme) => {
            setTheme(newTheme);
            localStorage.setItem('arena_theme', newTheme);
          }}
          spriteStyle={spriteStyle}
          onToggleSpriteStyle={(newStyle) => {
            setSpriteStyle(newStyle);
            localStorage.setItem('arena_sprite_style', newStyle);
          }}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

    </div>
    </SpriteStyleProvider>
  );
}
