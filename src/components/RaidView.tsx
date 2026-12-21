import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  Flame,
  Users,
  Clock,
  Shield,
  Swords,
  Sparkles,
  Copy,
  Check,
  UserPlus,
  Play,
  X,
  Disc,
  Zap,
  Crown,
  Gem,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import {
  PokemonInstance,
  RaidDailyConfig,
  RaidInvite,
  RaidLockedRoll,
  RaidParticipant,
  RaidRoom,
} from '../types/pokemon';
import {
  UserCloudData,
  db,
  fetchRaidRoom,
  fetchUserFromCloud,
  createRaidRoom,
  updateRaidRoom,
  deleteRaidRoom,
  subscribeOpenRaids,
  subscribeRaidRoom,
  subscribeRaidInvites,
  sendRaidInvite,
  respondRaidInvite,
  subscribeFriendsList,
  saveUserRaidState,
  syncUserToCloud,
  sanitizeData,
} from '../utils/firebase';
import {
  MEGA_SHARDS_REQUIRED,
  RAID_LOBBY_DURATION_MS,
  RAID_MAX_PLAYERS,
  buildCapturedPokemonFromRaid,
  buildRaidBossInstance,
  computeRaidBossLevel,
  computeRaidCaptureLevel,
  computeRaidRewards,
  formatRemainingTime,
  generateRaidRoomCode,
  getActiveRaidPool,
  getAllMegaStoneConfigs,
  getMegaShardKey,
  getRaidEntrySpriteUrl,
  rollRaidBoss,
} from '../utils/raidHelpers';
import { getMove } from '../data/movesData';
import { ITEMS_DATABASE } from '../data/itemsData';
import { TYPE_COLORS, TYPE_NAMES_PT } from '../data/typeChart';
import { calculateDamage, applyMegaEvolution, revertMegaEvolution, MEGA_DURATION_TURNS } from '../utils/pokemonCalc';
import { getAvailableMegaEvolution } from '../data/megaEvolutions';
import { applyDynamax, revertDynamax, getMaxMoveMeta, applyMaxMoveStatBonus } from '../data/dynamax';
import { DynamaxOverlay } from './DynamaxOverlay';
import { TransformationOverlay, TransformationEvent } from './TransformationOverlay';
import { soundEngine } from '../utils/soundEngine';
import { useSpriteStyle, getPokemonDisplaySprite, getPokemonFallbackSprite, shouldShowSurfboardOverlay } from '../utils/spriteStyle';
import { SurfboardUnderlay } from './SurfboardUnderlay';
import { TeamView } from './TeamView';
import { RarityBadge } from './RarityBadge';

interface RaidViewProps {
  userCloudProfile: UserCloudData;
  playerTeam: PokemonInstance[];
  pcBox: PokemonInstance[];
  userInventory: Record<string, number>;
  pokedollars: number;
  raidConfig: RaidDailyConfig | null;
  raidCooldownUntil: number;
  lockedRaidRoll: RaidLockedRoll | null;
  isAdmin: boolean;
  onUpdateTeamAndBox: (team: PokemonInstance[], box: PokemonInstance[]) => void;
  onUpdateInventory: (inv: Record<string, number>) => void;
  onRaidRewardClaimed: (params: {
    moneyGain: number;
    xpGain: number;
    updatedInventory: Record<string, number>;
    capturedPokemon?: PokemonInstance;
    cooldownUntil?: number;
    clearLock?: boolean;
  }) => void;
  onUpdateRaidLock: (lock: RaidLockedRoll | null) => void;
  onResetCooldownAdmin?: () => void;
  onBack: () => void;
}

export const RaidView: React.FC<RaidViewProps> = ({
  userCloudProfile,
  playerTeam,
  pcBox,
  userInventory,
  pokedollars,
  raidConfig,
  raidCooldownUntil,
  lockedRaidRoll,
  isAdmin,
  onUpdateTeamAndBox,
  onUpdateInventory,
  onRaidRewardClaimed,
  onUpdateRaidLock,
  onResetCooldownAdmin,
  onBack,
}) => {
  const { spriteStyle } = useSpriteStyle();
  const [hubTab, setHubTab] = useState<'rooms' | 'forge'>('rooms');
  const [openRaids, setOpenRaids] = useState<RaidRoom[]>([]);
  const [incomingInvites, setIncomingInvites] = useState<RaidInvite[]>([]);
  const [friendsList, setFriendsList] = useState<UserCloudData[]>([]);

  const [activeRaidId, setActiveRaidId] = useState<string | null>(null);
  const [raidRoom, setRaidRoom] = useState<RaidRoom | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const [isCreating, setIsCreating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<number>(Date.now());

  // Lobby team/box adjustment modal
  const [showTeamEditor, setShowTeamEditor] = useState(false);
  const [showInviteFriends, setShowInviteFriends] = useState(false);

  // Battle UI state
  const [battleMenu, setBattleMenu] = useState<'moves' | 'switch'>('moves');
  const [isMegaPending, setIsMegaPending] = useState(false);
  const [isDynamaxPending, setIsDynamaxPending] = useState(false);
  const [attackerLunge, setAttackerLunge] = useState<'player' | 'boss' | null>(null);
  const [floatingDamage, setFloatingDamage] = useState<{ target: 'player' | 'boss'; text: string; color: string } | null>(null);
  const [transformEvent, setTransformEvent] = useState<TransformationEvent | null>(null);
  const [playerFainting, setPlayerFainting] = useState(false);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [resolvingTurnNumber, setResolvingTurnNumber] = useState<number | null>(null);
  const resolvingTurnRef = useRef<number | null>(null);
  const lastSeenBossActionKeyRef = useRef<string>('');
  const prevMyPkmnHpRef = useRef<number | null>(null);

  // Capture & reward state
  const [selectedBallId, setSelectedBallId] = useState<string>('raid_ball');
  const [isThrowingBall, setIsThrowingBall] = useState(false);
  const [captureMessage, setCaptureMessage] = useState<string | null>(null);
  const [captureAttempts, setCaptureAttempts] = useState(0);
  const [hasCapturedBoss, setHasCapturedBoss] = useState(false);
  const [rewardSummary, setRewardSummary] = useState<{
    money: number;
    xp: number;
    stoneName: string;
    shardQty: number;
    bonusShardName?: string;
    bonusShardQty?: number;
    gotKeyStone: boolean;
  } | null>(null);

  const myUid = userCloudProfile.uid;
  const activePoolInfo = useMemo(() => getActiveRaidPool(raidConfig), [raidConfig]);
  const allMegaStones = useMemo(() => getAllMegaStoneConfigs(), []);
  const leadPokemonLevel = playerTeam[0]?.level || 1;
  const capturePreviewLevel = computeRaidCaptureLevel(85, leadPokemonLevel);

  // Tick every second for countdown timers
  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Subscribe to open raids, raid invites, and friends
  useEffect(() => {
    const unsubOpen = subscribeOpenRaids(setOpenRaids);
    const unsubInv = myUid ? subscribeRaidInvites(myUid, setIncomingInvites) : () => {};
    const unsubFriends = myUid
      ? subscribeFriendsList(myUid, async (uids) => {
          const profiles: UserCloudData[] = [];
          for (const fUid of uids) {
            const p = await fetchUserFromCloud(fUid);
            if (p) profiles.push(p);
          }
          setFriendsList(profiles);
        })
      : () => {};

    return () => {
      unsubOpen();
      unsubInv();
      unsubFriends();
    };
  }, [myUid]);

  // Subscribe to active raid room
  useEffect(() => {
    if (!activeRaidId) {
      setRaidRoom(null);
      return;
    }
    const unsub = subscribeRaidRoom(activeRaidId, (room) => {
      if (!room) {
        setErrorMsg('A sala de reide foi encerrada.');
        setActiveRaidId(null);
        setRaidRoom(null);
        return;
      }
      setRaidRoom(room);
    });
    return () => unsub();
  }, [activeRaidId]);

  const cooldownRemainingMs = Math.max(0, raidCooldownUntil - nowTick);
  const isOnCooldown = cooldownRemainingMs > 0;
  const isHost = raidRoom?.hostUid === myUid;
  const myParticipant: RaidParticipant | undefined = raidRoom?.participants?.[myUid];
  const myActivePokemon = myParticipant?.team?.[myParticipant.activeIndex];

  // Auto-grant victory rewards once when entering capture phase
  useEffect(() => {
    if (!raidRoom || raidRoom.status !== 'capture' || !myParticipant) return;
    if (myParticipant.rewardsClaimed || rewardSummary) return;

    const grantRewards = async () => {
      const hasKeyStone = (userInventory['key_stone'] || 0) > 0;
      const rew = computeRaidRewards(raidRoom, hasKeyStone, myParticipant.team || playerTeam, userInventory);
      const shardKey = getMegaShardKey(rew.primaryShardStoneId);
      const nextInv: Record<string, number> = {
        ...userInventory,
        [shardKey]: (userInventory[shardKey] || 0) + rew.primaryShardQty,
      };
      if (rew.bonusShardStoneId && rew.bonusShardQty) {
        const bKey = getMegaShardKey(rew.bonusShardStoneId);
        nextInv[bKey] = (nextInv[bKey] || 0) + rew.bonusShardQty;
      }
      if (rew.grantKeyStone) {
        nextInv['key_stone'] = 1;
      }

      const stoneItem = ITEMS_DATABASE[rew.primaryShardStoneId];
      const bonusShardItem = rew.bonusShardStoneId ? ITEMS_DATABASE[rew.bonusShardStoneId] : undefined;
      setRewardSummary({
        money: rew.money,
        xp: rew.battlePassXp,
        stoneName: stoneItem?.name || rew.primaryShardStoneId,
        shardQty: rew.primaryShardQty,
        bonusShardName: bonusShardItem?.name || rew.bonusShardStoneId,
        bonusShardQty: rew.bonusShardQty,
        gotKeyStone: rew.grantKeyStone,
      });

      const cooldownUntil = Date.now() + raidRoom.cooldownMinutes * 60_000;
      onRaidRewardClaimed({
        moneyGain: rew.money,
        xpGain: rew.battlePassXp,
        updatedInventory: nextInv,
        cooldownUntil,
        clearLock: true,
      });

      try {
        await updateDoc(doc(db, 'raids', raidRoom.id), {
          [`participants.${myUid}.rewardsClaimed`]: true,
        });
        await saveUserRaidState(myUid, { raidCooldownUntil: cooldownUntil, lockedRaidRoll: null });
      } catch (e) {
        console.warn('Failed to mark rewards claimed:', e);
      }

      soundEngine.playLevelUp();
    };

    grantRewards();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raidRoom?.status, raidRoom?.id, myParticipant?.rewardsClaimed]);

  // Reset local submission lock when a new players_turn begins
  useEffect(() => {
    if (!raidRoom || raidRoom.status !== 'battle') {
      setIsSubmittingAction(false);
      setResolvingTurnNumber(null);
      return;
    }
    if (raidRoom.phase === 'players_turn') {
      const aliveList = raidRoom.participantOrder
        .map((uid) => raidRoom.participants[uid])
        .filter((p) => p && !p.defeated);
      const allActedNow = aliveList.length > 0 && aliveList.every((p) => Boolean(p.pendingAction));
      if (!allActedNow && !raidRoom.participants[myUid]?.pendingAction) {
        setIsSubmittingAction(false);
      }
      if (resolvingTurnNumber !== null && resolvingTurnNumber !== raidRoom.turn) {
        setResolvingTurnNumber(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raidRoom?.id, raidRoom?.status, raidRoom?.phase, raidRoom?.turn]);

  // Host resolves turn automatically once all alive participants submit their action
  useEffect(() => {
    if (!raidRoom || !isHost || raidRoom.status !== 'battle' || raidRoom.phase !== 'players_turn') return;
    if (resolvingTurnRef.current === raidRoom.turn) return;

    const aliveParticipants = raidRoom.participantOrder
      .map((uid) => raidRoom.participants[uid])
      .filter((p) => p && !p.defeated);

    if (aliveParticipants.length === 0) return;

    const allActed = aliveParticipants.every((p) => Boolean(p.pendingAction));
    if (allActed) {
      resolvingTurnRef.current = raidRoom.turn;
      setResolvingTurnNumber(raidRoom.turn);
      resolveRaidTurn(raidRoom);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raidRoom, isHost]);

  // Host auto-starts lobby if timer runs out
  useEffect(() => {
    if (!raidRoom || !isHost || raidRoom.status !== 'lobby') return;
    if (nowTick >= raidRoom.lobbyExpiresAt) {
      handleStartRaidBattle();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowTick, raidRoom?.status, raidRoom?.lobbyExpiresAt, isHost]);

  const waitMs = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  const showFloating = (target: 'player' | 'boss', text: string, color: string) => {
    setFloatingDamage({ target, text, color });
    setTimeout(() => setFloatingDamage(null), 1300);
  };

  // Sync boss attack animation & cry for ALL clients (not just host)
  useEffect(() => {
    const act = raidRoom?.lastBossAction;
    if (!act || !raidRoom) return;
    const key = `${act.turn}_${act.moveName}_${act.damage}_${act.targetUid || 'aoe'}`;
    if (key === lastSeenBossActionKeyRef.current) return;
    lastSeenBossActionKeyRef.current = key;
    soundEngine.playCry(raidRoom.boss.pokedexId);
    setAttackerLunge('boss');
    setTimeout(() => setAttackerLunge(null), 450);
    if (act.damage > 0 && (act.mode === 'aoe' || act.targetUid === myUid)) {
      soundEngine.playHit('physical');
      showFloating('player', `-${act.damage}`, 'text-rose-400');
    }
  }, [raidRoom?.lastBossAction, raidRoom?.boss?.pokedexId, myUid]);

  // Track local Pokémon faint state so it plays fall animation and stays down until swapped
  useEffect(() => {
    const myP = raidRoom?.participants?.[myUid];
    const active = myP ? myP.team[myP.activeIndex] : null;
    if (!active) return;
    if (active.currentHp <= 0 && (prevMyPkmnHpRef.current === null || prevMyPkmnHpRef.current > 0)) {
      setPlayerFainting(true);
      soundEngine.playCry(active.pokedexId);
      soundEngine.playFaint();
    } else if (active.currentHp > 0 && playerFainting) {
      setPlayerFainting(false);
    }
    prevMyPkmnHpRef.current = active.currentHp;
  }, [raidRoom?.participants, myUid, playerFainting]);

  const makeParticipantSnapshot = (teamSrc: PokemonInstance[]): RaidParticipant => {
    const healedClone: PokemonInstance[] = teamSrc.slice(0, 6).map((p) => ({
      ...p,
      currentHp: Math.max(1, p.maxHp),
      status: 'none' as const,
      isMega: false,
      megaFormId: undefined,
      megaTurnsLeft: undefined,
    }));
    let megaUsed = false;
    if (healedClone[0]?.preferMegaForm && !healedClone[0].isDynamax) {
      const availMega = getAvailableMegaEvolution(healedClone[0].pokedexId, healedClone[0].heldItem, userInventory);
      if (availMega) {
        healedClone[0] = applyMegaEvolution(healedClone[0], availMega);
        megaUsed = true;
      }
    }
    return {
      uid: myUid,
      nickname: userCloudProfile.nickname || 'Treinador',
      avatar: userCloudProfile.avatar || 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',
      team: healedClone,
      activeIndex: 0,
      ready: false,
      pendingAction: null,
      defeated: false,
      megaUsed,
      damageDealt: 0,
      captured: false,
      rewardsClaimed: false,
    };
  };

  const handleCreateRaid = async () => {
    setErrorMsg(null);
    setStatusMsg(null);

    if (isOnCooldown) {
      setErrorMsg(`Aguarde o tempo de espera (${formatRemainingTime(cooldownRemainingMs)}) para entrar em outra reide.`);
      return;
    }
    if (!playerTeam || playerTeam.length === 0) {
      setErrorMsg('Você precisa ter pelo menos 1 Pokémon no seu time!');
      return;
    }

    setIsCreating(true);
    soundEngine.playClick();

    try {
      // Anti-reroll guarantee: reuse lockedRaidRoll until the player completes a raid,
      // unless the Admin banned that species from today's raids.
      let roll: RaidLockedRoll;
      const isLockedSpeciesBanned =
        lockedRaidRoll && activePoolInfo.excludedSpeciesIds.includes(lockedRaidRoll.speciesId);

      if (lockedRaidRoll && !isLockedSpeciesBanned) {
        roll = { ...lockedRaidRoll };
        // In battle, raid bosses are ALWAYS Lv. 80–90 (never reduced by player level)
        if (roll.level < 80 || roll.level > 90) {
          roll.level = computeRaidBossLevel();
          onUpdateRaidLock(roll);
          await saveUserRaidState(myUid, { lockedRaidRoll: roll });
        }
      } else {
        roll = rollRaidBoss(activePoolInfo.pool);
        onUpdateRaidLock(roll);
        await saveUserRaidState(myUid, { lockedRaidRoll: roll });
      }

      const bossInstance = await buildRaidBossInstance(roll);
      const roomCode = generateRaidRoomCode();
      const me = makeParticipantSnapshot(playerTeam);
      const isDmaxRaid = !roll.isMega && Boolean(roll.isDynamax);
      const isTitanRaid = !roll.isMega && !isDmaxRaid;

      const newRoom: RaidRoom = {
        id: roomCode,
        hostUid: myUid,
        hostNickname: userCloudProfile.nickname || 'Treinador',
        boss: bossInstance,
        bossMaxHp: bossInstance.maxHp,
        bossCurrentHp: bossInstance.maxHp,
        hpMultiplier: roll.hpMultiplier,
        atkMultiplier: roll.atkMultiplier,
        isMegaRaid: roll.isMega,
        megaFormId: roll.megaFormId,
        isDynamaxRaid: isDmaxRaid,
        isTitanRaid,
        rewardMegaStoneId: roll.rewardMegaStoneId,
        cooldownMinutes: roll.cooldownMinutes,
        maxPlayers: RAID_MAX_PLAYERS,
        participants: { [myUid]: me },
        participantOrder: [myUid],
        invitedUids: [],
        status: 'lobby',
        lobbyExpiresAt: Date.now() + RAID_LOBBY_DURATION_MS,
        phase: 'players_turn',
        turn: 1,
        logs: [
          `🔥 ${userCloudProfile.nickname} abriu uma Reide ${isDmaxRaid ? 'DYNAMAX' : isTitanRaid ? 'TITÃ' : 'MEGA'} contra ${bossInstance.displayName} (Nv.${bossInstance.level})!`,
          `⏳ Convide até 10 amigos e ajuste seu Time/Box antes do início!`,
        ],
        lastBossAction: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await createRaidRoom(newRoom);
      setActiveRaidId(roomCode);
      setRewardSummary(null);
      setHasCapturedBoss(false);
      setCaptureAttempts(0);
      setCaptureMessage(null);
      soundEngine.playCry(bossInstance.pokedexId);
    } catch (err: any) {
      console.error('Erro ao criar reide:', err);
      setErrorMsg(`Erro ao criar reide: ${err?.message || 'Verifique sua conexão.'}`);
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinRaid = async (roomId: string) => {
    setErrorMsg(null);
    if (isOnCooldown) {
      setErrorMsg(`Aguarde o tempo de espera (${formatRemainingTime(cooldownRemainingMs)}) para participar de outra reide.`);
      return;
    }
    const cleanId = roomId.trim().toUpperCase();
    if (!cleanId) return;

    try {
      const room = await fetchRaidRoom(cleanId);
      if (!room) {
        setErrorMsg(`Reide "${cleanId}" não encontrada.`);
        return;
      }
      if (room.status !== 'lobby') {
        if (room.participants[myUid]) {
          setActiveRaidId(cleanId);
          return;
        }
        setErrorMsg('Esta reide já começou ou foi encerrada.');
        return;
      }
      if (!room.participants[myUid] && room.participantOrder.length >= (room.maxPlayers || RAID_MAX_PLAYERS)) {
        setErrorMsg('Esta sala de reide já está cheia (10/10 jogadores).');
        return;
      }

      if (!room.participants[myUid]) {
        const me = makeParticipantSnapshot(playerTeam);
        await updateDoc(doc(db, 'raids', cleanId), {
          [`participants.${myUid}`]: sanitizeData(me),
          participantOrder: [...room.participantOrder, myUid],
          logs: [...room.logs, `✅ ${me.nickname} entrou na reide!`],
          updatedAt: new Date().toISOString(),
        });
      }

      setActiveRaidId(cleanId);
      setRewardSummary(null);
      setHasCapturedBoss(false);
      setCaptureAttempts(0);
      setCaptureMessage(null);
      soundEngine.playClick();
    } catch (err: any) {
      console.error('Erro ao entrar na reide:', err);
      setErrorMsg(`Falha ao entrar: ${err?.message || 'Tente novamente.'}`);
    }
  };

  const handleInviteFriend = async (friend: UserCloudData) => {
    if (!raidRoom) return;
    soundEngine.playClick();
    try {
      await sendRaidInvite({
        raidId: raidRoom.id,
        bossName: raidRoom.boss.displayName,
        bossSpeciesId: raidRoom.boss.pokedexId,
        bossIsMega: raidRoom.isMegaRaid,
        bossMegaFormId: raidRoom.megaFormId,
        bossIsDynamax: Boolean(raidRoom.isDynamaxRaid) && !raidRoom.isMegaRaid,
        bossIsTitan: Boolean(raidRoom.isTitanRaid),
        fromUid: myUid,
        fromNickname: userCloudProfile.nickname || 'Treinador',
        toUid: friend.uid,
      });
      await updateDoc(doc(db, 'raids', raidRoom.id), {
        invitedUids: Array.from(new Set([...(raidRoom.invitedUids || []), friend.uid])),
      });
      setStatusMsg(`Convite enviado para ${friend.nickname}!`);
      setTimeout(() => setStatusMsg(null), 2500);
    } catch (e: any) {
      setErrorMsg(`Erro ao convidar: ${e?.message || 'Tente novamente.'}`);
    }
  };

  const handleAcceptInvite = async (invite: RaidInvite) => {
    if (invite.id) {
      await respondRaidInvite(invite.id, 'accepted').catch(() => {});
    }
    await handleJoinRaid(invite.raidId);
  };

  const handleDeclineInvite = async (invite: RaidInvite) => {
    if (invite.id) {
      await respondRaidInvite(invite.id, 'declined').catch(() => {});
    }
    setIncomingInvites((prev) => prev.filter((i) => i.id !== invite.id));
  };

  const handleToggleReady = async () => {
    if (!raidRoom || !myParticipant) return;
    soundEngine.playClick();
    await updateDoc(doc(db, 'raids', raidRoom.id), {
      [`participants.${myUid}.ready`]: !myParticipant.ready,
    });
  };

  const handleExtendLobbyTime = async () => {
    if (!raidRoom || !isHost) return;
    soundEngine.playClick();
    await updateRaidRoom(raidRoom.id, {
      lobbyExpiresAt: Math.max(Date.now(), raidRoom.lobbyExpiresAt) + 60_000,
    });
  };

  const handleStartRaidBattle = async () => {
    if (!raidRoom || !isHost) return;
    soundEngine.playLevelUp();
    await updateRaidRoom(raidRoom.id, {
      status: 'battle',
      phase: 'players_turn',
      turn: 1,
      logs: [
        ...raidRoom.logs.slice(-15),
        `⚔️ A REIDE COMEÇOU! ${raidRoom.participantOrder.length} treinador(es) vs ${raidRoom.boss.displayName}!`,
        `👉 Turno 1 dos Treinadores: escolham seus ataques!`,
      ],
    });
  };

  const handleLeaveOrCancelRaid = async () => {
    if (!raidRoom) {
      setActiveRaidId(null);
      return;
    }
    soundEngine.playClick();
    try {
      if (isHost && raidRoom.status === 'lobby') {
        await deleteRaidRoom(raidRoom.id);
      } else if (
        raidRoom.status === 'finished' ||
        (raidRoom.status === 'capture' &&
          (raidRoom.participantOrder.length <= 1 ||
            (isHost && raidRoom.participantOrder.every((u) => raidRoom.participants[u]?.rewardsClaimed))))
      ) {
        await deleteRaidRoom(raidRoom.id);
      } else if (raidRoom.status === 'lobby') {
        const nextOrder = raidRoom.participantOrder.filter((u) => u !== myUid);
        const nextParts = { ...raidRoom.participants };
        delete nextParts[myUid];
        await updateRaidRoom(raidRoom.id, {
          participants: nextParts,
          participantOrder: nextOrder,
        });
      }
    } catch (e) {
      console.warn('Error leaving raid:', e);
    }
    setActiveRaidId(null);
    setRaidRoom(null);
    setRewardSummary(null);
    setHasCapturedBoss(false);
    resolvingTurnRef.current = null;
  };

  const handleSubmitMove = async (moveId: string) => {
    if (!raidRoom || !myParticipant || !myActivePokemon || myParticipant.defeated || myParticipant.pendingAction || isSubmittingAction || raidRoom.phase !== 'players_turn') return;
    setIsSubmittingAction(true);
    soundEngine.playClick();

    try {
      let updatedTeam = [...myParticipant.team];
      let currentPkmn = { ...updatedTeam[myParticipant.activeIndex] };
      let usedMega = false;
      let usedDynamax = false;

      // Handle Mega Evolution (once per battle, cannot stack with Dynamax)
      if (isMegaPending && !myParticipant.megaUsed && !currentPkmn.isDynamax) {
        const availMega = getAvailableMegaEvolution(currentPkmn.pokedexId, currentPkmn.heldItem, userInventory);
        if (availMega) {
          currentPkmn = applyMegaEvolution(currentPkmn, availMega);
          updatedTeam[myParticipant.activeIndex] = currentPkmn;
          setIsMegaPending(false);
          usedMega = true;
          setTransformEvent({
            type: 'mega',
            pokemonName: currentPkmn.displayName,
            spriteUrl: getPokemonDisplaySprite(currentPkmn, 'front', spriteStyle),
          });
          soundEngine.playLevelUp();
          soundEngine.playCry(currentPkmn.pokedexId);
          await waitMs(1250);
          setTransformEvent(null);
        }
      } else if (isDynamaxPending && !myParticipant.dynamaxUsed && currentPkmn.canDynamax && !currentPkmn.isMega) {
        currentPkmn = applyDynamax(currentPkmn);
        updatedTeam[myParticipant.activeIndex] = currentPkmn;
        setIsDynamaxPending(false);
        usedDynamax = true;
        setTransformEvent({
          type: currentPkmn.isGigantamax ? 'gigantamax' : 'dynamax',
          pokemonName: currentPkmn.displayName,
          spriteUrl: getPokemonDisplaySprite(currentPkmn, 'front', spriteStyle),
        });
        soundEngine.playLevelUp();
        soundEngine.playCry(currentPkmn.pokedexId);
        await waitMs(1300);
        setTransformEvent(null);
      }

      await updateDoc(doc(db, 'raids', raidRoom.id), {
        [`participants.${myUid}.team`]: sanitizeData(updatedTeam),
        ...(usedMega ? { [`participants.${myUid}.megaUsed`]: true } : {}),
        ...(usedDynamax ? { [`participants.${myUid}.dynamaxUsed`]: true } : {}),
        [`participants.${myUid}.pendingAction`]: { type: 'move', moveId, usedMega, usedDynamax },
      });
    } catch (err) {
      console.error('Failed to submit raid move:', err);
      setIsSubmittingAction(false);
    }
  };

  const handleSubmitSwitch = async (idx: number) => {
    if (!raidRoom || !myParticipant || idx === myParticipant.activeIndex || isSubmittingAction || myParticipant.pendingAction || raidRoom.phase !== 'players_turn') return;
    const target = myParticipant.team[idx];
    if (!target || target.currentHp <= 0) return;
    setIsSubmittingAction(true);
    soundEngine.playClick();
    setIsMegaPending(false);
    setIsDynamaxPending(false);
    setBattleMenu('moves');
    try {
      await updateDoc(doc(db, 'raids', raidRoom.id), {
        [`participants.${myUid}.pendingAction`]: { type: 'switch', switchIndex: idx },
      });
    } catch (err) {
      console.error('Failed to submit raid switch:', err);
      setIsSubmittingAction(false);
    }
  };

  // Authoritative turn resolver run by Host — paced step-by-step so every action can be read and felt!
  const resolveRaidTurn = async (roomSnapshot: RaidRoom) => {
    try {
      let bossCurrentHp = roomSnapshot.bossCurrentHp;
      const boss = { ...roomSnapshot.boss, currentHp: bossCurrentHp };
      const participants: Record<string, RaidParticipant> = JSON.parse(JSON.stringify(roomSnapshot.participants));
      const newLogs: string[] = [...roomSnapshot.logs.slice(-18)];

      newLogs.push(`— Turno ${roomSnapshot.turn}: Ação dos Treinadores —`);
      // Lock controls across all clients immediately and announce player turn phase
      await updateRaidRoom(roomSnapshot.id, {
        phase: 'boss_turn',
        logs: newLogs.slice(-24),
      });
      await waitMs(420);

      // 1. Apply each player action one-by-one with snappy, readable pacing
      for (const uid of roomSnapshot.participantOrder) {
        const p = participants[uid];
        if (!p || p.defeated) continue;
        const action = p.pendingAction;
        if (!action) continue;

        if (action.usedMega) {
          newLogs.push(`⚡ ${p.nickname} Mega Evoluiu ${p.team[p.activeIndex]?.displayName}!`);
          await updateRaidRoom(roomSnapshot.id, {
            phase: 'boss_turn',
            participants,
            logs: newLogs.slice(-24),
          });
          await waitMs(520);
        } else if (action.usedDynamax) {
          const dpk = p.team[p.activeIndex];
          newLogs.push(`☁️🔴 ${p.nickname} ativou ${dpk?.isGigantamax ? 'GIGANTAMAX' : 'DYNAMAX'} em ${dpk?.displayName}! (HP dobrado por 3 turnos)`);
          await updateRaidRoom(roomSnapshot.id, {
            phase: 'boss_turn',
            participants,
            logs: newLogs.slice(-24),
          });
          await waitMs(520);
        }

        if (action.type === 'switch' && typeof action.switchIndex === 'number') {
          const nextIdx = action.switchIndex;
          if (p.team[nextIdx] && p.team[nextIdx].currentHp > 0) {
            if (p.team[p.activeIndex]?.isDynamax) {
              p.team[p.activeIndex] = revertDynamax(p.team[p.activeIndex]);
            }
            p.activeIndex = nextIdx;
            soundEngine.playCry(p.team[nextIdx].pokedexId);
            newLogs.push(`🔄 ${p.nickname} trocou para ${p.team[nextIdx].displayName}!`);
          }
          p.pendingAction = null;
          await updateRaidRoom(roomSnapshot.id, {
            phase: 'boss_turn',
            participants,
            logs: newLogs.slice(-24),
          });
          await waitMs(550);
          continue;
        }

        if (action.type === 'move' && action.moveId) {
          const attacker = p.team[p.activeIndex];
          if (!attacker || attacker.currentHp <= 0) {
            p.pendingAction = null;
            continue;
          }
          const move = getMove(action.moveId);
          const maxMeta = attacker.isDynamax ? getMaxMoveMeta(move) : null;

          // Trigger player attack animation & cry
          soundEngine.playCry(attacker.pokedexId);
          setAttackerLunge('player');
          setTimeout(() => setAttackerLunge(null), 400);

          if (maxMeta?.isGuard) {
            attacker.protected = true;
            newLogs.push(`🛡️ ${p.nickname} (${attacker.displayName}) usou Max Guard e se protegeu!`);
          } else {
            const dmgRes = calculateDamage(attacker, boss, action.moveId, 'none');
            const moveLabel = maxMeta ? maxMeta.name : move.name;

            if (move.category === 'status') {
              newLogs.push(`✨ ${p.nickname} (${attacker.displayName}) usou ${moveLabel}!`);
            } else if (dmgRes.damage <= 0) {
              newLogs.push(`💨 ${p.nickname} (${attacker.displayName}) usou ${moveLabel}, mas não surtiu efeito!`);
            } else {
              bossCurrentHp = Math.max(0, bossCurrentHp - dmgRes.damage);
              boss.currentHp = bossCurrentHp;
              p.damageDealt = (p.damageDealt || 0) + dmgRes.damage;
              soundEngine.playHit(dmgRes.isCritical ? 'critical' : dmgRes.typeEffectiveness > 1 ? 'super' : 'physical');
              showFloating(
                'boss',
                `-${dmgRes.damage}${dmgRes.isCritical ? '!' : ''}`,
                dmgRes.typeEffectiveness > 1 ? 'text-amber-300' : 'text-rose-300'
              );
              let bonusNote = '';
              if (maxMeta?.statChange) {
                const applied = applyMaxMoveStatBonus(attacker, boss, maxMeta);
                p.team[p.activeIndex] = applied.attacker;
                boss.statStages = applied.defender.statStages;
                bonusNote = applied.note;
              }
              const effTxt =
                dmgRes.typeEffectiveness >= 2
                  ? ' Super eficaz!'
                  : dmgRes.typeEffectiveness > 0 && dmgRes.typeEffectiveness < 1
                  ? ' Pouco eficaz...'
                  : '';
              newLogs.push(`⚔️ ${p.nickname} (${attacker.displayName}) usou ${moveLabel} e causou ${dmgRes.damage} de dano!${effTxt}${bonusNote}`);
            }
          }

          // Decrement PP safely
          const mIdx = attacker.moves.findIndex((m) => m.moveId === action.moveId);
          if (mIdx >= 0 && attacker.moves[mIdx].pp > 0) {
            attacker.moves[mIdx].pp -= 1;
          }
        }

        p.pendingAction = null;
        await updateRaidRoom(roomSnapshot.id, {
          phase: 'boss_turn',
          bossCurrentHp,
          boss: { ...boss, currentHp: bossCurrentHp },
          participants,
          logs: newLogs.slice(-24),
        });
        await waitMs(650);

        if (bossCurrentHp <= 0) break;
      }

      // Check Boss Defeat!
      if (bossCurrentHp <= 0) {
        soundEngine.playCry(boss.pokedexId);
        soundEngine.playFaint();
        newLogs.push(`🏆 ${boss.displayName} FOI DERROTADO pelo grupo!`);
        await updateRaidRoom(roomSnapshot.id, {
          phase: 'boss_turn',
          bossCurrentHp: 0,
          boss: { ...boss, currentHp: 0 },
          participants,
          logs: newLogs.slice(-24),
        });
        await waitMs(750);

        soundEngine.playVictory();
        newLogs.push(`🎯 Fase de Captura: joguem Poké Bolas à vontade — sem limite e ele não revida!`);
        await updateRaidRoom(roomSnapshot.id, {
          bossCurrentHp: 0,
          boss: { ...boss, currentHp: 0 },
          participants,
          status: 'capture',
          phase: 'capture',
          logs: newLogs.slice(-24),
          lastBossAction: null,
        });
        return;
      }

      // 2. Boss Turn! Announce first, wait, attack, show faints, wait, THEN switch replacements
      const aliveUids = roomSnapshot.participantOrder.filter((uid) => {
        const p = participants[uid];
        return p && !p.defeated && p.team[p.activeIndex] && p.team[p.activeIndex].currentHp > 0;
      });

      let lastBossAction: RaidRoom['lastBossAction'] = null;
      const pendingReplacements: Array<{ uid: string; faintedName: string }> = [];

      if (aliveUids.length > 0) {
        const damagingMoves = boss.moves
          .map((m) => getMove(m.moveId))
          .filter((m) => m.category !== 'status' && m.power > 0);
        const chosenMove =
          damagingMoves.length > 0
            ? damagingMoves[Math.floor(Math.random() * damagingMoves.length)]
            : getMove('tackle');

        const useAoe = aliveUids.length > 1 && Math.random() < 0.45;
        newLogs.push(`— Turno do Chefe: ${boss.displayName} prepara ${chosenMove.name}! —`);
        await updateRaidRoom(roomSnapshot.id, {
          phase: 'boss_turn',
          logs: newLogs.slice(-24),
        });
        await waitMs(650);

        if (useAoe) {
          let totalSharedDmg = 0;
          for (const uid of aliveUids) {
            const p = participants[uid];
            const targetPkmn = p.team[p.activeIndex];
            if (targetPkmn.protected) {
              targetPkmn.protected = false;
              newLogs.push(`🛡️ ${targetPkmn.displayName} (${p.nickname}) bloqueou o ataque com Max Guard!`);
              continue;
            }
            const raw = calculateDamage(boss, targetPkmn, chosenMove.id, 'none');
            const splitFactor = Math.max(0.55, 1.0 / Math.sqrt(aliveUids.length));
            const finalDmg = Math.max(16, Math.round(raw.damage * splitFactor * 1.25));
            targetPkmn.currentHp = Math.max(0, targetPkmn.currentHp - finalDmg);
            totalSharedDmg += finalDmg;

            if (targetPkmn.currentHp <= 0) {
              pendingReplacements.push({ uid, faintedName: targetPkmn.displayName });
            }
          }
          newLogs.push(`🌪️ ${boss.displayName} dividiu ${chosenMove.name} entre todos os ${aliveUids.length} treinadores (${totalSharedDmg} dano total)!`);
          lastBossAction = {
            mode: 'aoe',
            moveName: chosenMove.name,
            damage: totalSharedDmg,
            turn: roomSnapshot.turn,
          };
        } else {
          const targetUid = aliveUids[Math.floor(Math.random() * aliveUids.length)];
          const p = participants[targetUid];
          const targetPkmn = p.team[p.activeIndex];
          let finalDmg = 0;
          if (targetPkmn.protected) {
            targetPkmn.protected = false;
            newLogs.push(`🛡️ ${targetPkmn.displayName} (${p.nickname}) bloqueou ${chosenMove.name} com Max Guard!`);
          } else {
            const raw = calculateDamage(boss, targetPkmn, chosenMove.id, 'none');
            finalDmg = Math.max(22, Math.round(raw.damage * 1.35));
            targetPkmn.currentHp = Math.max(0, targetPkmn.currentHp - finalDmg);
            newLogs.push(`🎯 ${boss.displayName} focou ${chosenMove.name} em ${targetPkmn.displayName} (${p.nickname}) causando ${finalDmg} de dano!`);
          }

          if (targetPkmn.currentHp <= 0) {
            pendingReplacements.push({ uid: targetUid, faintedName: targetPkmn.displayName });
          }

          lastBossAction = {
            mode: 'single',
            targetUid,
            targetNickname: p.nickname,
            moveName: chosenMove.name,
            damage: finalDmg,
            turn: roomSnapshot.turn,
          };
        }

        // Push boss damage first so fainted Pokémon remain visibly at 0 HP and play fall animation!
        await updateRaidRoom(roomSnapshot.id, {
          phase: 'boss_turn',
          bossCurrentHp,
          boss: { ...boss, currentHp: bossCurrentHp },
          participants,
          logs: newLogs.slice(-24),
          lastBossAction,
        });
        await waitMs(pendingReplacements.length > 0 ? 850 : 650);

        // Now announce faints and send in replacement Pokémon
        if (pendingReplacements.length > 0) {
          for (const rep of pendingReplacements) {
            const p = participants[rep.uid];
            const faintedPkmn = p.team[p.activeIndex];
            if (faintedPkmn?.isDynamax) {
              p.team[p.activeIndex] = revertDynamax(faintedPkmn);
            }
            const nextAlive = p.team.findIndex((m) => m.currentHp > 0);
            if (nextAlive >= 0) {
              p.activeIndex = nextAlive;
              newLogs.push(`💥 ${rep.faintedName} de ${p.nickname} desmaiou! Entrou ${p.team[nextAlive].displayName}.`);
            } else {
              p.defeated = true;
              newLogs.push(`☠️ Todos os Pokémon de ${p.nickname} foram derrotados!`);
            }
          }
          await updateRaidRoom(roomSnapshot.id, {
            phase: 'boss_turn',
            participants,
            logs: newLogs.slice(-24),
          });
          await waitMs(650);
        }
      }

      // End-of-turn Dynamax & Mega countdown & clear Max Guard
      for (const uid of roomSnapshot.participantOrder) {
        const p = participants[uid];
        if (!p) continue;
        let active = p.team[p.activeIndex];
        if (!active) continue;
        active.protected = false;
        if (active.isDynamax) {
          const nextTurns = (active.dynamaxTurnsLeft ?? 1) - 1;
          if (nextTurns <= 0) {
            active = revertDynamax(active);
            p.team[p.activeIndex] = active;
            newLogs.push(`☁️ A energia Dynamax de ${active.displayName} (${p.nickname}) acabou!`);
          } else {
            active.dynamaxTurnsLeft = nextTurns;
          }
        }
        if (active.isMega) {
          const nextMegaTurns = (active.megaTurnsLeft ?? MEGA_DURATION_TURNS) - 1;
          if (nextMegaTurns <= 0) {
            const oldName = active.displayName;
            active = revertMegaEvolution(active);
            p.team[p.activeIndex] = active;
            newLogs.push(`⚡ A Mega Evolução de ${oldName} (${p.nickname}) terminou!`);
          } else {
            active.megaTurnsLeft = nextMegaTurns;
          }
        }
      }

      const anyoneStillAlive = roomSnapshot.participantOrder.some((uid) => !participants[uid]?.defeated);

      if (!anyoneStillAlive) {
        newLogs.push(`💀 Todos os treinadores foram derrotados! Reorganizem seus times e tentem novamente.`);
        await updateRaidRoom(roomSnapshot.id, {
          bossCurrentHp,
          boss: { ...boss, currentHp: bossCurrentHp },
          participants,
          status: 'finished',
          logs: newLogs.slice(-8),
          lastBossAction,
        });
        // Auto-delete finished raid doc shortly after everyone sees the result
        setTimeout(() => {
          deleteRaidRoom(roomSnapshot.id).catch(() => {});
        }, 8000);
        return;
      }

      const nextTurn = roomSnapshot.turn + 1;
      newLogs.push(`👉 Turno ${nextTurn} dos Treinadores!`);

      await updateRaidRoom(roomSnapshot.id, {
        bossCurrentHp,
        boss: { ...boss, currentHp: bossCurrentHp },
        participants,
        phase: 'players_turn',
        turn: nextTurn,
        logs: newLogs.slice(-8),
        lastBossAction,
      });
    } finally {
      resolvingTurnRef.current = null;
      setResolvingTurnNumber(null);
    }
  };

  // Capture Phase — Unlimited throws, boss never fights back!
  const handleThrowRaidBall = async () => {
    if (!raidRoom || isThrowingBall || hasCapturedBoss) return;
    setIsThrowingBall(true);
    setCaptureMessage(null);
    soundEngine.playClick();

    const isFreeRaidBall = selectedBallId === 'raid_ball';
    const ballMult = isFreeRaidBall ? 1.0 : ITEMS_DATABASE[selectedBallId]?.ballMultiplier || 1.0;

    let nextInv = { ...userInventory };
    if (!isFreeRaidBall) {
      const owned = nextInv[selectedBallId] || 0;
      if (owned <= 0) {
        setSelectedBallId('raid_ball');
        setCaptureMessage('Sem essa bola — troque para outra ou use a Poké Bola de Reide grátis!');
        setIsThrowingBall(false);
        return;
      }
      nextInv[selectedBallId] = owned - 1;
      onUpdateInventory(nextInv);
    }

    await new Promise((r) => setTimeout(r, 700));
    setCaptureAttempts((c) => c + 1);

    // Master Ball guarantees capture; otherwise generous catch chance that increases with each throw (guaranteed by throw #8!)
    const baseChance = isFreeRaidBall ? 0.34 : Math.min(0.95, 0.32 * ballMult);
    const pityBoost = captureAttempts * 0.1;
    const caught = ballMult >= 255 || Math.random() < Math.min(1, baseChance + pityBoost);

    if (caught) {
      soundEngine.playCatchSuccess();
      const caughtInstance = await buildCapturedPokemonFromRaid(raidRoom, leadPokemonLevel);
      setHasCapturedBoss(true);
      const reducedNote =
        caughtInstance.level < raidRoom.boss.level
          ? ` (HP normalizado e nível ajustado para Nv.${caughtInstance.level})`
          : ` (Nv.${caughtInstance.level} • HP normalizado)`;
      setCaptureMessage(
        `🎉 ${caughtInstance.displayName} ${caughtInstance.isShiny ? '✨ SHINY ' : ''}${
          caughtInstance.canDynamax ? '☁️ (apto a Dynamax!) ' : caughtInstance.isTitan ? '⚔️ (Titã • sem Dynamax) ' : ''
        }foi capturado com sucesso!${reducedNote}`
      );

      onRaidRewardClaimed({
        moneyGain: 0,
        xpGain: 0,
        updatedInventory: nextInv,
        capturedPokemon: caughtInstance,
      });

      await updateDoc(doc(db, 'raids', raidRoom.id), {
        [`participants.${myUid}.captured`]: true,
      }).catch(() => {});
    } else {
      soundEngine.playHit('notVery');
      setCaptureMessage(`💨 Quase! ${raidRoom.boss.displayName} escapou da bola, mas não revida. Tente novamente!`);
    }

    setIsThrowingBall(false);
  };

  // Mega Stone Forge handler
  const handleForgeMegaStone = (stoneId: string, stoneName: string) => {
    const shardKey = getMegaShardKey(stoneId);
    const currentShards = userInventory[shardKey] || 0;
    if (currentShards < MEGA_SHARDS_REQUIRED) return;

    const updatedInv: Record<string, number> = {
      ...userInventory,
      [shardKey]: currentShards - MEGA_SHARDS_REQUIRED,
      [stoneId]: (userInventory[stoneId] || 0) + 1,
    };
    onUpdateInventory(updatedInv);
    soundEngine.playLevelUp();
    setStatusMsg(`⚡ Você forjou 1x ${stoneName}! Equipe no seu Pokémon pela Mochila para Mega Evoluir!`);
    setTimeout(() => setStatusMsg(null), 4000);
  };

  // Sync updated team/box from lobby editor into Firestore room
  const handleLobbyTeamUpdate = async (newTeam: PokemonInstance[], newBox: PokemonInstance[]) => {
    onUpdateTeamAndBox(newTeam, newBox);
    if (raidRoom && raidRoom.status === 'lobby') {
      const updated = makeParticipantSnapshot(newTeam);
      await updateDoc(doc(db, 'raids', raidRoom.id), {
        [`participants.${myUid}.team`]: sanitizeData(updated.team),
        [`participants.${myUid}.activeIndex`]: 0,
      }).catch(() => {});
    }
  };

  const bossHpPercent = raidRoom
    ? Math.max(0, Math.min(100, Math.round((raidRoom.bossCurrentHp / raidRoom.bossMaxHp) * 100)))
    : 0;
  const lobbyCountdownMs = raidRoom ? Math.max(0, raidRoom.lobbyExpiresAt - nowTick) : 0;

  // Nested Team/Box Editor modal inside Lobby
  if (showTeamEditor) {
    return (
      <div className="min-h-screen bg-slate-950">
        <div className="bg-amber-950/60 border-b border-amber-500/40 px-4 py-2 text-center text-xs font-bold text-amber-200">
          Ajustando Time/Box para a Reide #{raidRoom?.id} • Tempo restante: {formatRemainingTime(lobbyCountdownMs)}
        </div>
        <TeamView
          playerTeam={playerTeam}
          pcBox={pcBox}
          onUpdateTeamAndBox={handleLobbyTeamUpdate}
          onBack={() => setShowTeamEditor(false)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 flex flex-col justify-between select-none">
      <TransformationOverlay event={transformEvent} />
      {/* Header */}
      <div className="max-w-5xl mx-auto w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={() => {
              if (raidRoom) handleLeaveOrCancelRaid();
              else {
                soundEngine.playClick();
                onBack();
              }
            }}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-800 text-xs font-bold transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            {raidRoom ? 'Sair da Reide' : 'Menu Principal'}
          </button>

          <div className="flex items-center gap-2">
            {isOnCooldown && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-950/70 border border-amber-500/50 text-amber-300 text-xs font-mono font-bold">
                <Clock className="w-3.5 h-3.5" />
                Cooldown: {formatRemainingTime(cooldownRemainingMs)}
              </div>
            )}
            {isOnCooldown && isAdmin && onResetCooldownAdmin && (
              <button
                onClick={onResetCooldownAdmin}
                className="px-2.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-[10px] font-black uppercase"
              >
                Reset (Admin)
              </button>
            )}
            <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-amber-400 font-bold">
              ₽{pokedollars.toLocaleString('pt-BR')}
            </div>
          </div>
        </div>

        {/* Notifications */}
        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-bold flex items-center justify-between">
            <span>{statusMsg}</span>
            <button onClick={() => setStatusMsg(null)}><X className="w-4 h-4" /></button>
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-300 text-xs font-bold flex items-center justify-between">
            <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4" />{errorMsg}</span>
            <button onClick={() => setErrorMsg(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* ========================= HUB VIEW (NO ACTIVE ROOM) ========================= */}
        {!raidRoom && (
          <div className="space-y-5">
            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-500/15 border border-fuchsia-500/40 text-fuchsia-300 text-xs font-black uppercase tracking-wider mb-2">
                <Flame className="w-3.5 h-3.5" /> Reides Cooperativas (até 10 Jogadores)
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">Arena de Reides & Mega Pedras</h1>
              <p className="text-xs text-slate-400 mt-1">
                Única forma natural de desafiar Lendários, Míticos, Ultra Beasts, Paradox e Mega Evoluções!
              </p>
            </div>

            {/* Hub Tabs */}
            <div className="flex justify-center gap-2">
              <button
                onClick={() => { soundEngine.playClick(); setHubTab('rooms'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
                  hubTab === 'rooms'
                    ? 'bg-fuchsia-600 border-fuchsia-400 text-white shadow-lg shadow-fuchsia-950/50'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-4 h-4" /> Salas & Convites ({openRaids.length + incomingInvites.length})
              </button>
              <button
                onClick={() => { soundEngine.playClick(); setHubTab('forge'); }}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
                  hubTab === 'forge'
                    ? 'bg-amber-500 border-amber-300 text-slate-950 shadow-lg shadow-amber-950/50'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Gem className="w-4 h-4" /> Forja de Mega Pedras
              </button>
            </div>

            {hubTab === 'rooms' ? (
              <div className="space-y-4">
                {/* Incoming Raid Invites */}
                {incomingInvites.length > 0 && (
                  <div className="bg-indigo-950/60 border border-indigo-500/50 rounded-2xl p-4 space-y-2">
                    <h3 className="text-xs font-black text-indigo-300 uppercase tracking-wider flex items-center gap-2">
                      <UserPlus className="w-4 h-4" /> Convites Recebidos ({incomingInvites.length})
                    </h3>
                    {incomingInvites.map((inv) => (
                      <div key={inv.id} className="flex items-center justify-between bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 gap-2">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={getRaidEntrySpriteUrl(
                              inv.bossSpeciesId,
                              inv.bossIsMega,
                              inv.bossMegaFormId,
                              spriteStyle,
                              false,
                              inv.bossIsDynamax
                            )}
                            alt={inv.bossName}
                            data-pokemon-sprite="true"
                            referrerPolicy="no-referrer"
                            className={`w-10 h-10 object-contain ${inv.bossIsDynamax ? 'dynamax-sprite-effect scale-110' : inv.bossIsTitan ? 'titan-sprite-effect scale-105' : ''}`}
                          />
                          <div>
                            <div className="text-xs font-bold text-white">
                              {inv.fromNickname} convidou você para: {inv.bossName}
                            </div>
                            <div className="text-[10px] font-mono text-indigo-300">Sala #{inv.raidId}</div>
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleAcceptInvite(inv)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black"
                          >
                            Entrar
                          </button>
                          <button
                            onClick={() => handleDeclineInvite(inv)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold"
                          >
                            Recusar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Create & Join Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Create Raid */}
                  <div className="bg-slate-900 border border-fuchsia-500/40 rounded-2xl p-5 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="text-base font-black text-white flex items-center gap-2">
                        <Flame className="w-5 h-5 text-fuchsia-400" /> Criar Nova Reide
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Um Pokémon da rotação de hoje é sorteado e fica travado até você concluir a reide (evita recriação para trocar o chefe).
                      </p>

                      {lockedRaidRoll && !activePoolInfo.excludedSpeciesIds.includes(lockedRaidRoll.speciesId) && (
                        <div className="mt-3 p-2.5 rounded-xl bg-fuchsia-950/50 border border-fuchsia-500/30 flex items-center gap-3">
                          <img
                            src={getRaidEntrySpriteUrl(
                              lockedRaidRoll.speciesId,
                              lockedRaidRoll.isMega,
                              lockedRaidRoll.megaFormId,
                              spriteStyle,
                              lockedRaidRoll.isShiny,
                              lockedRaidRoll.isDynamax
                            )}
                            alt={lockedRaidRoll.speciesName}
                            data-pokemon-sprite="true"
                            referrerPolicy="no-referrer"
                            className={`w-11 h-11 object-contain ${lockedRaidRoll.isDynamax ? 'dynamax-sprite-effect scale-110' : 'titan-sprite-effect scale-105'}`}
                          />
                          <div>
                            <div className="text-[10px] font-black uppercase text-fuchsia-300">
                              Chefe Travado • {lockedRaidRoll.isDynamax ? '☁️ DYNAMAX' : '⚔️ TITÃ'}
                            </div>
                            <div className="text-xs font-bold text-white">
                              {lockedRaidRoll.speciesName} Nv.{Math.max(80, Math.min(90, lockedRaidRoll.level))}
                              {lockedRaidRoll.isShiny && ' ✨'}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              HP {lockedRaidRoll.hpMultiplier}x • ATK {lockedRaidRoll.atkMultiplier}x • Cooldown {lockedRaidRoll.cooldownMinutes}m
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={handleCreateRaid}
                      disabled={isCreating || isOnCooldown}
                      className={`w-full py-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all active:scale-95 ${
                        isCreating || isOnCooldown
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white shadow-lg shadow-fuchsia-950/60'
                      }`}
                    >
                      <Flame className="w-4 h-4" />
                      {isOnCooldown
                        ? `Aguarde ${formatRemainingTime(cooldownRemainingMs)}`
                        : isCreating
                        ? 'Invocando Chefe...'
                        : lockedRaidRoll
                        ? `Abrir Reide (${lockedRaidRoll.speciesName})`
                        : 'Sortear & Criar Reide'}
                    </button>
                  </div>

                  {/* Join by Code */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="text-base font-black text-white flex items-center gap-2">
                        <Users className="w-5 h-5 text-sky-400" /> Entrar por Código
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Recebeu o código de um amigo? Digite abaixo para entrar direto no lobby (até 10 jogadores).
                      </p>
                      <input
                        type="text"
                        maxLength={8}
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                        placeholder="Ex: R4X9KP"
                        className="mt-3 w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono font-bold text-white uppercase tracking-widest focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                    <button
                      onClick={() => handleJoinRaid(joinCodeInput)}
                      disabled={!joinCodeInput.trim() || isOnCooldown}
                      className="w-full py-3 rounded-xl font-black text-xs bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white transition-all active:scale-95"
                    >
                      Entrar na Sala
                    </button>
                  </div>
                </div>

                {/* Open Lobbies */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" /> Reides Abertas Agora ({openRaids.length})
                  </h3>
                  {openRaids.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                      Nenhuma sala de reide aberta no momento. Crie a primeira e convide seus amigos!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {openRaids.map((r) => (
                        <div key={r.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={getPokemonDisplaySprite(r.boss, 'front', spriteStyle)}
                              alt={r.boss.displayName}
                              data-pokemon-sprite="true"
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 object-contain shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-black text-white truncate flex items-center gap-1">
                                {r.boss.displayName}
                                {r.isMegaRaid && <span className="text-[9px] bg-fuchsia-500/20 text-fuchsia-300 px-1.5 rounded">MEGA</span>}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Host: {r.hostNickname} • <span className="font-mono text-sky-400">#{r.id}</span>
                              </div>
                              <div className="text-[10px] font-mono text-emerald-400">
                                {r.participantOrder.length}/{r.maxPlayers || 10} jogadores • Cooldown {r.cooldownMinutes}m
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => handleJoinRaid(r.id)}
                            disabled={isOnCooldown || r.participantOrder.length >= (r.maxPlayers || 10)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-black shrink-0"
                          >
                            Entrar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Today's Available Raid Pool */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-2">
                      <Crown className="w-4 h-4" /> Pokémon de Reide Disponíveis — {activePoolInfo.label}
                    </h3>
                    {activePoolInfo.endsAt && (
                      <span className="text-[10px] font-mono text-amber-400 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-lg">
                        Até {new Date(activePoolInfo.endsAt).toLocaleString('pt-BR')}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center justify-between flex-wrap gap-1">
                    <span>
                      Na batalha, todo chefe vem <strong className="text-white">Nv.80–90</strong> com HP gigante. Ao capturar, o HP volta ao normal{' '}
                      {leadPokemonLevel > 70 ? (
                        <>e mantém <strong className="text-emerald-300">Nv.80–90</strong> (seu líder é Nv.{leadPokemonLevel}).</>
                      ) : (
                        <>e o nível reduz para <strong className="text-amber-300">Nv.{capturePreviewLevel}</strong> (seu líder é ≤ Nv.70).</>
                      )}
                    </span>
                    <span className="font-mono text-amber-300">2 Dynamax • Restante: Titãs</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {activePoolInfo.pool.map((entry, idx) => (
                      <div
                        key={`${entry.speciesId}_${entry.megaFormId || (entry.isDynamax ? 'dmax' : 'titan')}_${idx}`}
                        className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1 ${
                          entry.isMega
                            ? 'bg-fuchsia-950/30 border-fuchsia-500/40'
                            : entry.isDynamax
                            ? 'bg-red-950/30 border-rose-500/40'
                            : 'bg-amber-950/20 border-amber-500/40'
                        }`}
                      >
                        <img
                          src={getRaidEntrySpriteUrl(entry.speciesId, entry.isMega, entry.megaFormId, spriteStyle, false, entry.isDynamax)}
                          alt={entry.speciesName}
                          data-pokemon-sprite="true"
                          referrerPolicy="no-referrer"
                          className={`w-12 h-12 object-contain ${entry.isDynamax ? 'dynamax-sprite-effect scale-110' : 'titan-sprite-effect scale-105'}`}
                        />
                        <div className="text-[11px] font-bold text-white truncate w-full">{entry.speciesName}</div>
                        <div className="flex items-center gap-1 flex-wrap justify-center">
                          {entry.isMega ? (
                            <span className="text-[9px] font-black bg-fuchsia-500/30 text-fuchsia-200 px-1.5 py-0.5 rounded">MEGA</span>
                          ) : entry.isDynamax ? (
                            <span className="text-[9px] font-black bg-rose-500/30 text-rose-200 px-1.5 py-0.5 rounded">DYNAMAX</span>
                          ) : (
                            <span className="text-[9px] font-black bg-amber-500/30 text-amber-200 px-1.5 py-0.5 rounded">TITÃ</span>
                          )}
                          <span className="text-[9px] font-mono text-slate-400">Nv.80–90</span>
                        </div>
                        <div className="text-[9px] font-mono text-amber-400">
                          HP {entry.hpMultiplier}x • ATK {entry.atkMultiplier}x
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* ========================= MEGA STONE FORGE TAB ========================= */
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-base font-black text-white flex items-center gap-2">
                      <Gem className="w-5 h-5 text-fuchsia-400" /> Forja de Mega Pedras
                    </h3>
                    <p className="text-xs text-slate-400">
                      Junte <strong className="text-white">{MEGA_SHARDS_REQUIRED} fragmentos</strong> vencendo reides para forjar a Mega Stone e equipar na Mochila.
                    </p>
                  </div>
                  <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                    (userInventory['key_stone'] || 0) > 0
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}>
                    <Zap className="w-4 h-4" />
                    {(userInventory['key_stone'] || 0) > 0
                      ? 'Key Stone: Desbloqueada ✓'
                      : 'Key Stone: Vença 1 Reide'}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {allMegaStones.map(({ stoneId, stoneName, sprite, mega }) => {
                    const shards = userInventory[getMegaShardKey(stoneId)] || 0;
                    const owned = userInventory[stoneId] || 0;
                    const canForge = shards >= MEGA_SHARDS_REQUIRED;
                    const pct = Math.min(100, Math.round((shards / MEGA_SHARDS_REQUIRED) * 100));

                    return (
                      <div key={stoneId} className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 justify-between">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img src={sprite} alt={stoneName} referrerPolicy="no-referrer" className="w-10 h-10 object-contain bg-slate-900 p-1.5 rounded-lg border border-slate-800 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-black text-white truncate">{stoneName}</div>
                              <div className="text-[10px] text-fuchsia-300 font-semibold truncate">{mega.name}</div>
                              <div className="text-[10px] font-mono text-slate-400">Possui: {owned}x</div>
                            </div>
                          </div>
                          <img
                            src={getRaidEntrySpriteUrl(mega.baseSpeciesId, true, mega.id, spriteStyle)}
                            alt={mega.name}
                            data-pokemon-sprite="true"
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 object-contain shrink-0"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                            <span>Fragmentos</span>
                            <span className="text-white font-bold">{shards} / {MEGA_SHARDS_REQUIRED}</span>
                          </div>
                          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-fuchsia-500 to-amber-400 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <button
                          onClick={() => handleForgeMegaStone(stoneId, stoneName)}
                          disabled={!canForge}
                          className={`w-full py-1.5 rounded-lg text-xs font-black transition-all ${
                            canForge
                              ? 'bg-gradient-to-r from-fuchsia-500 to-amber-500 text-slate-950 hover:brightness-110 active:scale-95'
                              : 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                          }`}
                        >
                          {canForge ? '⚡ Forjar Mega Stone' : 'Vença Reides'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================= LOBBY VIEW ========================= */}
        {raidRoom && raidRoom.status === 'lobby' && (
          <div className="space-y-4">
            {/* Boss Banner */}
            <div className="bg-gradient-to-br from-fuchsia-950/80 via-slate-900 to-purple-950/70 border border-fuchsia-500/50 rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xl">
              <div className="flex items-center gap-4">
                <div className="relative flex items-center justify-center">
                  {(raidRoom.isDynamaxRaid || raidRoom.boss.isDynamax) && (
                    <DynamaxOverlay isGigantamax={raidRoom.boss.isGigantamax} compact />
                  )}
                  <img
                    src={getPokemonDisplaySprite(raidRoom.boss, 'front', spriteStyle)}
                    alt={raidRoom.boss.displayName}
                    data-pokemon-sprite="true"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      const fb = getPokemonFallbackSprite(raidRoom.boss, 'front', spriteStyle);
                      if (fb && target.src !== fb) target.src = fb;
                    }}
                    className={`w-24 h-24 sm:w-28 sm:h-28 object-contain relative z-10 ${
                      raidRoom.isDynamaxRaid || raidRoom.boss.isDynamax
                        ? 'dynamax-sprite-effect scale-125'
                        : raidRoom.isTitanRaid || raidRoom.boss.isTitan
                        ? 'titan-sprite-effect scale-115'
                        : 'drop-shadow-[0_0_20px_rgba(217,70,239,0.5)]'
                    }`}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {raidRoom.isMegaRaid ? (
                      <span className="text-[10px] font-black bg-fuchsia-500 text-white px-2 py-0.5 rounded-full uppercase">
                        ⚡ MEGA REIDE
                      </span>
                    ) : raidRoom.isDynamaxRaid || raidRoom.boss.isDynamax ? (
                      <span className="text-[10px] font-black bg-rose-600 text-white px-2 py-0.5 rounded-full uppercase">
                        ☁️ {raidRoom.boss.isGigantamax ? 'GIGANTAMAX' : 'DYNAMAX'} REIDE
                      </span>
                    ) : (
                      <span className="text-[10px] font-black bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full uppercase">
                        ⚔️ REIDE TITÃ (SEM DYNAMAX)
                      </span>
                    )}
                    {raidRoom.boss.isShiny && (
                      <span className="text-[10px] font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full uppercase">
                        ✨ SHINY
                      </span>
                    )}
                    <RarityBadge
                      pokedexId={raidRoom.boss.pokedexId}
                      isRestricted={raidRoom.boss.isRestricted}
                      isPseudoLegendary={raidRoom.boss.isPseudoLegendary}
                      isMythical={raidRoom.boss.isMythical}
                      isUltraBeast={raidRoom.boss.isUltraBeast}
                      isParadox={raidRoom.boss.isParadox}
                    />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    {raidRoom.boss.displayName} <span className="text-sm font-mono text-fuchsia-300">Nv.{raidRoom.boss.level}</span>
                  </h2>
                  <div className="flex gap-1.5 mt-1">
                    {raidRoom.boss.types.map((t) => (
                      <span key={t} className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${TYPE_COLORS[t].bg} ${TYPE_COLORS[t].text}`}>
                        {TYPE_NAMES_PT[t]}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-300 font-mono mt-1.5">
                    HP {raidRoom.bossMaxHp} ({raidRoom.hpMultiplier}x) • ATK {raidRoom.atkMultiplier}x • Cooldown {raidRoom.cooldownMinutes}m
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center sm:items-end gap-2">
                <div className="flex items-center gap-2 bg-slate-950/90 border border-slate-700 px-3 py-1.5 rounded-xl">
                  <span className="text-[10px] uppercase text-slate-400 font-bold">Código:</span>
                  <span className="font-mono font-black text-sky-400 tracking-widest text-sm">{raidRoom.id}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(raidRoom.id);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 1800);
                    }}
                    className="text-slate-400 hover:text-white"
                  >
                    {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex items-center gap-1.5 text-amber-300 font-mono text-sm font-black bg-amber-950/60 border border-amber-500/40 px-3 py-1 rounded-xl">
                  <Clock className="w-4 h-4" />
                  Preparação: {formatRemainingTime(lobbyCountdownMs)}
                </div>
              </div>
            </div>

            {/* Action Buttons in Lobby */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowTeamEditor(true)}
                className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center justify-center gap-2"
              >
                <Users className="w-4 h-4" /> Ajustar Time / Box
              </button>

              <button
                onClick={() => setShowInviteFriends(!showInviteFriends)}
                className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" /> Convidar Amigos ({friendsList.length})
              </button>

              <button
                onClick={handleToggleReady}
                className={`flex-1 min-w-[120px] py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 border ${
                  myParticipant?.ready
                    ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                    : 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {myParticipant?.ready ? 'Pronto!' : 'Marcar Pronto'}
              </button>

              {isHost && (
                <>
                  <button
                    onClick={handleExtendLobbyTime}
                    className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 text-xs font-bold"
                  >
                    +1 min
                  </button>
                  <button
                    onClick={handleStartRaidBattle}
                    className="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-black flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Play className="w-4 h-4 fill-current" /> Iniciar Reide Agora!
                  </button>
                </>
              )}
            </div>

            {/* Invite Friends Drawer */}
            {showInviteFriends && (
              <div className="bg-slate-900 border border-sky-500/40 rounded-2xl p-4 space-y-2">
                <h4 className="text-xs font-black text-sky-300 uppercase">Seus Amigos</h4>
                {friendsList.length === 0 ? (
                  <p className="text-xs text-slate-400">Adicione amigos no menu Social para enviar convites diretos, ou compartilhe o código <strong className="text-sky-400 font-mono">{raidRoom.id}</strong>!</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {friendsList.map((f) => {
                      const alreadyIn = raidRoom.participantOrder.includes(f.uid);
                      const alreadyInvited = raidRoom.invitedUids?.includes(f.uid);
                      return (
                        <div key={f.uid} className="flex items-center justify-between bg-slate-950 border border-slate-800 p-2.5 rounded-xl">
                          <span className="text-xs font-bold text-white truncate">{f.nickname}</span>
                          <button
                            disabled={alreadyIn || alreadyInvited}
                            onClick={() => handleInviteFriend(f)}
                            className="px-3 py-1 rounded-lg text-[11px] font-black bg-sky-500 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                          >
                            {alreadyIn ? 'Na sala' : alreadyInvited ? 'Convidado' : 'Convidar'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Participants Slots (max 10) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-black text-slate-300 uppercase tracking-wider">
                  Grupo da Reide ({raidRoom.participantOrder.length} / {RAID_MAX_PLAYERS})
                </h3>
                <span className="text-[10px] text-slate-400">Até 10 jogadores cooperando</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {Array.from({ length: RAID_MAX_PLAYERS }).map((_, slotIdx) => {
                  const uid = raidRoom.participantOrder[slotIdx];
                  const p = uid ? raidRoom.participants[uid] : null;
                  if (!p) {
                    return (
                      <div key={slotIdx} className="h-24 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 flex items-center justify-center text-[10px] text-slate-600 font-bold">
                        Vaga #{slotIdx + 1}
                      </div>
                    );
                  }
                  const lead = p.team[0];
                  return (
                    <div
                      key={uid}
                      className={`p-2 rounded-xl border text-center flex flex-col items-center justify-between ${
                        p.ready
                          ? 'bg-emerald-950/40 border-emerald-500/60'
                          : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      <div className="text-[10px] font-black text-white truncate w-full flex items-center justify-center gap-1">
                        {uid === raidRoom.hostUid && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                        <span className="truncate">{p.nickname}</span>
                      </div>
                      {lead && (
                        <div className="relative flex items-center justify-center w-11 h-11">
                          <img
                            src={getPokemonDisplaySprite(lead, 'front', spriteStyle)}
                            alt={lead.displayName}
                            data-pokemon-sprite="true"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              const target = e.currentTarget as HTMLImageElement;
                              const fb = getPokemonFallbackSprite(lead, 'front', spriteStyle);
                              if (fb && target.src !== fb) target.src = fb;
                            }}
                            className="w-11 h-11 object-contain relative z-10"
                          />
                          {shouldShowSurfboardOverlay(lead, spriteStyle) && (
                            <SurfboardUnderlay className="w-11 h-3 absolute bottom-0 z-0" />
                          )}
                        </div>
                      )}
                      <span className={`text-[9px] font-black uppercase ${p.ready ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {p.ready ? 'Pronto ✓' : 'Preparando...'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ========================= BATTLE & CAPTURE VIEW ========================= */}
        {raidRoom && (raidRoom.status === 'battle' || raidRoom.status === 'capture' || raidRoom.status === 'finished') && (
          <div className="space-y-3">
            {/* Boss Giant HP Header */}
            <div className="bg-slate-900/95 border border-fuchsia-500/50 rounded-2xl p-3.5 shadow-xl">
              <div className="flex justify-between items-center text-xs font-black mb-1.5">
                <span className="text-white flex items-center gap-2">
                  {raidRoom.isMegaRaid && <span className="text-[10px] bg-fuchsia-500 text-white px-2 py-0.5 rounded-full">MEGA</span>}
                  {raidRoom.boss.displayName} <span className="font-mono text-fuchsia-300">Nv.{raidRoom.boss.level}</span>
                  {raidRoom.boss.isShiny && <span className="text-amber-400">✨</span>}
                </span>
                <span className="font-mono text-fuchsia-200">
                  {raidRoom.bossCurrentHp} / {raidRoom.bossMaxHp} HP ({bossHpPercent}%)
                </span>
              </div>
              <div className="w-full h-3.5 bg-slate-950 rounded-full overflow-hidden border border-slate-700 p-0.5">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    bossHpPercent > 50
                      ? 'bg-gradient-to-r from-fuchsia-500 to-purple-500'
                      : bossHpPercent > 20
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                      : 'bg-gradient-to-r from-red-600 to-rose-500'
                  }`}
                  style={{ width: `${bossHpPercent}%` }}
                />
              </div>
              <div className="flex justify-between items-center mt-1.5 text-[10px] font-bold text-slate-400">
                <span>
                  {raidRoom.status === 'capture'
                    ? '🎯 CHEFE DERROTADO — FASE DE CAPTURA (Sem limite de bolas!)'
                    : raidRoom.status === 'finished'
                    ? 'Reide encerrada'
                    : `Turno ${raidRoom.turn} • ${raidRoom.phase === 'players_turn' ? 'Fase dos Treinadores' : 'Turno do Chefe'}`}
                </span>
                {raidRoom.lastBossAction && raidRoom.status === 'battle' && (
                  <span className="text-rose-300">
                    Último ataque: {raidRoom.lastBossAction.moveName} ({raidRoom.lastBossAction.mode === 'aoe' ? 'EM TODOS!' : `em ${raidRoom.lastBossAction.targetNickname}`})
                  </span>
                )}
              </div>
            </div>

            {/* Arena Stage */}
            <div className="bg-gradient-to-b from-purple-950/70 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-4 sm:p-6 flex flex-col justify-between min-h-[250px] relative overflow-hidden">
              {/* Top: Boss */}
              <div className="flex justify-center items-center relative pt-6">
                {floatingDamage?.target === 'boss' && (
                  <div className={`absolute -top-2 z-30 font-black text-lg animate-bounce ${floatingDamage.color}`}>
                    {floatingDamage.text}
                  </div>
                )}
                {(raidRoom.isDynamaxRaid || raidRoom.boss.isDynamax) && (
                  <DynamaxOverlay isGigantamax={raidRoom.boss.isGigantamax} />
                )}
                <div
                  className={`relative z-10 flex items-center justify-center transition-transform duration-300 ${
                    raidRoom.isDynamaxRaid || raidRoom.boss.isDynamax
                      ? 'dynamax-scale-enemy'
                      : raidRoom.isTitanRaid || raidRoom.boss.isTitan
                      ? 'titan-scale-enemy'
                      : ''
                  }`}
                >
                  <img
                    key={`boss_${raidRoom.boss.pokedexId}_${raidRoom.isDynamaxRaid || raidRoom.boss.isDynamax ? 'dmax' : raidRoom.isTitanRaid || raidRoom.boss.isTitan ? 'titan' : raidRoom.boss.isMega ? 'mega' : 'base'}`}
                    src={getPokemonDisplaySprite(raidRoom.boss, 'front', spriteStyle)}
                    alt={raidRoom.boss.displayName}
                    data-pokemon-sprite="true"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      const fb = getPokemonFallbackSprite(raidRoom.boss, 'front', spriteStyle);
                      if (fb && target.src !== fb) target.src = fb;
                    }}
                    className={`w-36 h-36 sm:w-44 sm:h-44 object-contain transition-all duration-300 ${
                      raidRoom.isDynamaxRaid || raidRoom.boss.isDynamax
                        ? 'dynamax-sprite-effect'
                        : raidRoom.isTitanRaid || raidRoom.boss.isTitan
                        ? 'titan-sprite-effect'
                        : 'drop-shadow-[0_0_25px_rgba(217,70,239,0.55)]'
                    } ${
                      attackerLunge === 'boss' ? 'animate-lunge-enemy' : ''
                    } ${isThrowingBall ? 'scale-0' : ''} ${
                      raidRoom.bossCurrentHp <= 0
                        ? raidRoom.status === 'capture'
                          ? 'opacity-55 grayscale-[60%] translate-y-4 scale-90'
                          : 'animate-faint-stay'
                        : ''
                    }`}
                  />
                </div>
              </div>

              {/* Bottom: My Active Pokémon */}
              {myActivePokemon && raidRoom.status === 'battle' && (
                <div className="flex items-end justify-between gap-4 mt-4">
                  <div className="flex items-center gap-3">
                    <div className="relative flex items-center justify-center">
                      {myActivePokemon.isDynamax && (
                        <DynamaxOverlay turnsLeft={myActivePokemon.dynamaxTurnsLeft} isGigantamax={myActivePokemon.isGigantamax} compact />
                      )}
                      {shouldShowSurfboardOverlay(myActivePokemon, spriteStyle) && (
                        <SurfboardUnderlay className="w-24 sm:w-28 h-6 sm:h-8 absolute bottom-0 z-[5]" />
                      )}
                      <div
                        className={`relative z-10 flex items-center justify-center transition-transform duration-300 ${
                          myActivePokemon.isDynamax ? 'dynamax-scale-player' : ''
                        }`}
                      >
                        <img
                          key={`raid_my_${myActivePokemon.instanceId || myActivePokemon.pokedexId}_${myActivePokemon.isDynamax ? 'dmax' : myActivePokemon.isMega ? 'mega' : 'base'}`}
                          src={getPokemonDisplaySprite(myActivePokemon, 'back', spriteStyle)}
                          alt={myActivePokemon.displayName}
                          data-pokemon-sprite="true"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            const target = e.currentTarget as HTMLImageElement;
                            const fb = getPokemonFallbackSprite(myActivePokemon, 'back', spriteStyle);
                            const fbFront = getPokemonFallbackSprite(myActivePokemon, 'front', spriteStyle);
                            if (fb && target.src !== fb) target.src = fb;
                            else if (fbFront && target.src !== fbFront) target.src = fbFront;
                          }}
                          className={`w-24 h-24 sm:w-32 sm:h-32 object-contain transition-all ${
                            myActivePokemon.isDynamax ? 'dynamax-sprite-effect' : ''
                          } ${attackerLunge === 'player' ? 'animate-lunge-player' : ''} ${
                            playerFainting
                              ? 'animate-faint-defeat'
                              : myActivePokemon.currentHp <= 0
                              ? 'animate-faint-stay'
                              : ''
                          }`}
                        />
                      </div>
                    </div>
                    <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-2.5 min-w-[160px]">
                      <div className="text-xs font-black text-white flex items-center gap-1.5 flex-wrap">
                        {myActivePokemon.displayName}
                        {myActivePokemon.isMega && (
                          <span className="text-[9px] bg-pink-500/30 text-pink-200 px-1.5 rounded">
                            MEGA {myActivePokemon.megaTurnsLeft ?? MEGA_DURATION_TURNS}T
                          </span>
                        )}
                        {myActivePokemon.isDynamax && (
                          <span className="text-[9px] bg-rose-500/40 text-rose-100 px-1.5 rounded">
                            {myActivePokemon.isGigantamax ? 'G-MAX' : 'D-MAX'} {myActivePokemon.dynamaxTurnsLeft}T
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        HP {myActivePokemon.currentHp}/{myActivePokemon.maxHp}
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-emerald-500 transition-all"
                          style={{ width: `${Math.max(0, Math.min(100, (myActivePokemon.currentHp / myActivePokemon.maxHp) * 100))}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Group Strip (All participants status) */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {raidRoom.participantOrder.map((uid) => {
                const p = raidRoom.participants[uid];
                if (!p) return null;
                const pk = p.team[p.activeIndex];
                return (
                  <div
                    key={uid}
                    className={`min-w-[130px] p-2 rounded-xl border text-[10px] shrink-0 ${
                      p.defeated
                        ? 'bg-red-950/40 border-red-800 opacity-60'
                        : p.pendingAction
                        ? 'bg-emerald-950/40 border-emerald-500/60'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="font-bold text-white truncate flex items-center justify-between gap-1">
                      <span className="truncate">{p.nickname}</span>
                      <span>{p.defeated ? '💀' : p.pendingAction ? '✓' : '…'}</span>
                    </div>
                    {pk && (
                      <div className="text-slate-400 truncate">{pk.displayName} ({pk.currentHp}/{pk.maxHp})</div>
                    )}
                    <div className="text-amber-400 font-mono">Dano: {p.damageDealt || 0}</div>
                  </div>
                );
              })}
            </div>

            {/* Battle Log */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 h-24 overflow-y-auto text-[11px] font-mono text-slate-300 space-y-0.5">
              {raidRoom.logs.slice(-10).map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>

            {/* CONTROLS: BATTLE */}
            {raidRoom.status === 'battle' && myParticipant && (() => {
              const aliveParticipantsNow = raidRoom.participantOrder
                .map((uid) => raidRoom.participants[uid])
                .filter((p) => p && !p.defeated);
              const allAliveActedNow =
                aliveParticipantsNow.length > 0 &&
                aliveParticipantsNow.every((p) => Boolean(p.pendingAction));
              const isTurnExecutingNow =
                raidRoom.phase !== 'players_turn' ||
                allAliveActedNow ||
                resolvingTurnNumber === raidRoom.turn;
              const isWaitingOthers = !isTurnExecutingNow && (isSubmittingAction || Boolean(myParticipant.pendingAction));

              return (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2.5">
                {myParticipant.defeated ? (
                  <div className="text-center text-xs text-rose-300 font-bold py-3">
                    Todos os seus Pokémon desmaiaram! Torça pelo seu grupo derrotar o chefe para garantir sua recompensa e captura!
                  </div>
                ) : isTurnExecutingNow ? (
                  <div className="flex items-center justify-center gap-2 py-4 px-3">
                    <RefreshCw className="w-4 h-4 animate-spin text-fuchsia-400" />
                    <span className="text-xs sm:text-sm font-black text-fuchsia-200">
                      Executando turno... Acompanhe os ataques!
                    </span>
                  </div>
                ) : isWaitingOthers ? (
                  <div className="flex items-center justify-between gap-3 py-2 px-2">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      {isSubmittingAction && !myParticipant.pendingAction
                        ? 'Registrando sua ação...'
                        : 'Ação registrada! Aguardando os outros treinadores...'}
                    </span>
                    {isHost && myParticipant.pendingAction && (
                      <button
                        onClick={() => {
                          if (resolvingTurnRef.current === raidRoom.turn) return;
                          resolvingTurnRef.current = raidRoom.turn;
                          setResolvingTurnNumber(raidRoom.turn);
                          resolveRaidTurn(raidRoom);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-black shrink-0"
                      >
                        Executar Turno Agora
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setBattleMenu('moves')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 ${
                            battleMenu === 'moves' ? 'bg-fuchsia-600 text-white' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          <Swords className="w-3.5 h-3.5" /> Atacar
                        </button>
                        <button
                          onClick={() => setBattleMenu('switch')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 ${
                            battleMenu === 'switch' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          <Users className="w-3.5 h-3.5" /> Trocar
                        </button>
                      </div>

                      <div className="flex gap-2 flex-wrap">
                        {myActivePokemon &&
                          !myParticipant.megaUsed &&
                          !myActivePokemon.isMega &&
                          !myActivePokemon.isDynamax &&
                          !isDynamaxPending &&
                          getAvailableMegaEvolution(myActivePokemon.pokedexId, myActivePokemon.heldItem, userInventory) && (
                            <button
                              onClick={() => setIsMegaPending(!isMegaPending)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-black border ${
                                isMegaPending
                                  ? 'bg-pink-500 border-pink-200 text-white animate-pulse'
                                  : 'bg-slate-950 border-pink-500/50 text-pink-300'
                              }`}
                            >
                              ⚡ {isMegaPending ? 'MEGA ATIVADA!' : 'MEGA EVOLUÇÃO'}
                            </button>
                          )}

                        {myActivePokemon &&
                          !myParticipant.dynamaxUsed &&
                          myActivePokemon.canDynamax &&
                          !myActivePokemon.isDynamax &&
                          !myActivePokemon.isMega &&
                          !isMegaPending && (
                            <button
                              onClick={() => setIsDynamaxPending(!isDynamaxPending)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-black border ${
                                isDynamaxPending
                                  ? 'bg-rose-600 border-rose-200 text-white animate-pulse'
                                  : 'bg-slate-950 border-rose-500/50 text-rose-300'
                              }`}
                            >
                              ☁️ {isDynamaxPending ? 'DYNAMAX ATIVADO!' : myActivePokemon.isGigantamax ? 'GIGANTAMAX' : 'DYNAMAX'}
                            </button>
                          )}
                      </div>
                    </div>

                    {battleMenu === 'moves' && myActivePokemon && (
                      <div className="grid grid-cols-2 gap-2">
                        {myActivePokemon.moves.map((m) => {
                          const md = getMove(m.moveId);
                          const maxMeta = myActivePokemon.isDynamax || isDynamaxPending ? getMaxMoveMeta(md) : null;
                          return (
                            <button
                              key={m.moveId}
                              onClick={() => handleSubmitMove(m.moveId)}
                              className={`p-2.5 rounded-xl border text-left transition-all active:scale-95 ${
                                maxMeta
                                  ? 'bg-red-950/60 border-rose-500/60 hover:bg-red-900/60'
                                  : 'bg-slate-950 border-slate-800 hover:border-fuchsia-500'
                              }`}
                            >
                              <div className="flex justify-between items-center text-xs font-bold text-white gap-1">
                                <span className="truncate">{maxMeta ? maxMeta.name : md.name}</span>
                                <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded shrink-0 ${TYPE_COLORS[md.type].bg} ${TYPE_COLORS[md.type].text}`}>
                                  {TYPE_NAMES_PT[md.type]}
                                </span>
                              </div>
                              <div className="text-[10px] font-mono text-slate-400 mt-1">
                                {maxMeta
                                  ? `${maxMeta.isGuard ? 'Protege' : `Poder ${maxMeta.power}`} • ${maxMeta.effectText}`
                                  : `Poder ${md.power || '—'} • PP ${m.pp}/${m.maxPp}`}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {battleMenu === 'switch' && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {myParticipant.team.map((pk, idx) => (
                          <button
                            key={idx}
                            disabled={idx === myParticipant.activeIndex || pk.currentHp <= 0}
                            onClick={() => handleSubmitSwitch(idx)}
                            className="p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500 disabled:opacity-40 flex items-center gap-2 text-left"
                          >
                            <div className="relative flex items-center justify-center w-9 h-9 shrink-0">
                              <img
                                src={getPokemonDisplaySprite(pk, 'front', spriteStyle)}
                                alt={pk.displayName}
                                data-pokemon-sprite="true"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  const target = e.currentTarget as HTMLImageElement;
                                  const fb = getPokemonFallbackSprite(pk, 'front', spriteStyle);
                                  if (fb && target.src !== fb) target.src = fb;
                                }}
                                className="w-9 h-9 object-contain relative z-10"
                              />
                              {shouldShowSurfboardOverlay(pk, spriteStyle) && (
                                <SurfboardUnderlay className="w-9 h-2.5 absolute bottom-0 z-0" />
                              )}
                            </div>
                            <div>
                              <div className="text-xs font-bold text-white">{pk.displayName}</div>
                              <div className="text-[10px] font-mono text-slate-400">{pk.currentHp}/{pk.maxHp} HP</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
              );
            })()}

            {/* CONTROLS: CAPTURE PHASE */}
            {raidRoom.status === 'capture' && (
              <div className="bg-gradient-to-br from-emerald-950/70 via-slate-900 to-fuchsia-950/60 border border-emerald-500/50 rounded-2xl p-4 space-y-4">
                <div className="text-center">
                  <h3 className="text-lg font-black text-emerald-300">
                    🏆 Vitória na Reide! Capture {raidRoom.boss.displayName}
                  </h3>
                  <p className="text-xs text-slate-300">
                    Jogue Poké Bolas até ele entrar — sem limite e ele não vai revidar com ataques!
                  </p>
                </div>

                {rewardSummary && (
                  <div className="space-y-2 text-center text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2">
                        <div className="text-[10px] text-slate-400">Pokédólares</div>
                        <div className="font-mono font-black text-amber-400">+₽{rewardSummary.money}</div>
                      </div>
                      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2">
                        <div className="text-[10px] text-slate-400">XP do Passe</div>
                        <div className="font-mono font-black text-yellow-300">+{rewardSummary.xp} XP</div>
                      </div>
                      <div className="bg-slate-950/80 border border-fuchsia-500/40 rounded-xl p-2">
                        <div className="text-[10px] text-fuchsia-300">Fragmento Mega</div>
                        <div className="font-black text-white">+{rewardSummary.shardQty}x {rewardSummary.stoneName}</div>
                      </div>
                      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2">
                        <div className="text-[10px] text-slate-400">Cooldown</div>
                        <div className="font-mono font-black text-sky-300">{raidRoom.cooldownMinutes} min</div>
                      </div>
                    </div>
                    {rewardSummary.bonusShardName && rewardSummary.bonusShardQty && (
                      <div className="flex flex-wrap justify-center gap-2">
                        <div className="bg-purple-950/60 border border-purple-400/50 rounded-xl px-3 py-1.5 font-bold text-purple-200">
                          ✨ Bônus do seu time: +{rewardSummary.bonusShardQty}x Fragmento de {rewardSummary.bonusShardName}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {captureMessage && (
                  <div className={`p-3 rounded-xl text-xs font-bold text-center border ${
                    hasCapturedBoss
                      ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                      : 'bg-amber-950/70 border-amber-500/40 text-amber-200'
                  }`}>
                    {captureMessage}
                  </div>
                )}

                {!hasCapturedBoss ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2 justify-center">
                      <button
                        onClick={() => setSelectedBallId('raid_ball')}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                          selectedBallId === 'raid_ball'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <Disc className="w-4 h-4" /> Poké Bola de Reide (Grátis ∞)
                      </button>
                      {['poke_ball', 'great_ball', 'ultra_ball', 'master_ball'].map((ballId) => {
                        const qty = userInventory[ballId] || 0;
                        const item = ITEMS_DATABASE[ballId];
                        if (!item || qty <= 0) return null;
                        return (
                          <button
                            key={ballId}
                            onClick={() => setSelectedBallId(ballId)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                              selectedBallId === ballId
                                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                : 'bg-slate-950 border-slate-800 text-slate-400'
                            }`}
                          >
                            <img src={item.sprite} alt={item.name} className="w-4 h-4 object-contain" />
                            <span>{item.name.split(' ')[0]} ({qty})</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={handleThrowRaidBall}
                      disabled={isThrowingBall}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg active:scale-95 transition-all"
                    >
                      {isThrowingBall ? 'Arremessando...' : `🎯 Arremessar Bola (Tentativa #${captureAttempts + 1})`}
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setActiveRaidId(null);
                        setRaidRoom(null);
                        setHubTab('forge');
                      }}
                      className="flex-1 py-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-black text-xs"
                    >
                      Ver Fragmentos na Forja
                    </button>
                    <button
                      onClick={onBack}
                      className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                    >
                      Voltar ao Menu Principal
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* CONTROLS: DEFEATED */}
            {raidRoom.status === 'finished' && (
              <div className="bg-red-950/50 border border-red-500/40 rounded-2xl p-4 text-center space-y-3">
                <h3 className="text-base font-black text-red-300">O grupo foi derrotado desta vez!</h3>
                <p className="text-xs text-slate-300">
                  Ajuste seu time ou convide mais amigos e tente novamente (você NÃO entrou em cooldown).
                </p>
                <button
                  onClick={() => { setActiveRaidId(null); setRaidRoom(null); }}
                  className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-black"
                >
                  Voltar ao Hub de Reides
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
