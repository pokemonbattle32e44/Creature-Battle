import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  initializeFirestore,
  setLogLevel,
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  updateDoc,
  deleteDoc,
  addDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfigJson from '../../firebase-applet-config.json';
import {
  PokemonInstance,
  GameEvent,
  BroadcastEncounter,
  GameMission,
  RaidDailyConfig,
  RaidLockedRoll,
  RaidRoom,
  RaidInvite,
} from '../types/pokemon';

// Initialize Firebase
const firebaseConfig = {
  apiKey: firebaseConfigJson.apiKey,
  authDomain: firebaseConfigJson.authDomain,
  projectId: firebaseConfigJson.projectId,
  storageBucket: firebaseConfigJson.storageBucket,
  messagingSenderId: firebaseConfigJson.messagingSenderId,
  appId: firebaseConfigJson.appId,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(
  app,
  { ignoreUndefinedProperties: true },
  firebaseConfigJson.firestoreDatabaseId || '(default)'
);
setLogLevel('error');

export function sanitizeData<T>(data: T): T {
  return JSON.parse(JSON.stringify(data));
}

export const ADMIN_EMAILS = ['abacate2035@gmail.com', 'canalcondominio7@gmail.com'];

export function checkIsAdmin(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase().trim());
}

export interface UserCloudData {
  uid: string;
  email: string;
  nickname: string;
  avatar: string;
  money: number;
  isAdmin: boolean;
  elo: number;
  wins: number;
  losses: number;
  winStreak: number;
  team: PokemonInstance[];
  pcBox: PokemonInstance[];
  inventory: Record<string, number>;
  pokedexCaught: number[];
  pokedexSeen: number[];
  pokedexCount?: number;
  favoritePokemonId?: number;
  battlePassVersion?: string;
  battlePassXp?: number;
  claimedBattlePassTiers?: number[];
  pendingBattlePassEncounters?: PokemonInstance[];
  missionProgress?: Record<string, { current: number; completed: boolean; claimed: boolean }>;
  raidCooldownUntil?: number;
  lockedRaidRoll?: RaidLockedRoll | null;
  createdAt: string;
  lastLogin: string;
}

// User Profile Functions
export async function syncUserToCloud(userProfile: UserCloudData): Promise<void> {
  if (!userProfile.uid) return;
  const userRef = doc(db, 'users', userProfile.uid);
  const rawData = {
    ...userProfile,
    isAdmin: checkIsAdmin(userProfile.email),
    lastLogin: new Date().toISOString(),
  };
  const dataToSave = sanitizeData(rawData);
  await setDoc(userRef, dataToSave, { merge: true });
}

export async function fetchUserFromCloud(uid: string): Promise<UserCloudData | null> {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  if (snap.exists()) {
    return snap.data() as UserCloudData;
  }
  return null;
}

export const getUserCloudData = fetchUserFromCloud;

export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// Search users
export async function searchUserByNicknameOrUid(searchQuery: string): Promise<UserCloudData[]> {
  if (!searchQuery.trim()) return [];
  const usersRef = collection(db, 'users');
  const q = query(
    usersRef,
    where('nickname', '>=', searchQuery),
    where('nickname', '<=', searchQuery + '\uf8ff'),
    limit(10)
  );
  const snap = await getDocs(q);
  const results: UserCloudData[] = [];
  snap.forEach((d) => {
    results.push(d.data() as UserCloudData);
  });
  return results;
}

// Top Players / Leaderboard
export async function getTopRankedPlayers(limitNum = 20): Promise<UserCloudData[]> {
  const usersRef = collection(db, 'users');
  const q = query(usersRef, orderBy('elo', 'desc'), limit(limitNum));
  const snap = await getDocs(q);
  const players: UserCloudData[] = [];
  snap.forEach((d) => {
    players.push(d.data() as UserCloudData);
  });
  return players;
}

// Friend Requests
export async function sendFriendRequest(fromUser: UserCloudData, toUid: string): Promise<void> {
  const reqRef = collection(db, 'friendRequests');
  await addDoc(reqRef, {
    fromUid: fromUser.uid,
    fromNickname: fromUser.nickname,
    fromAvatar: fromUser.avatar,
    toUid,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
}

export function subscribeFriendRequests(uid: string, callback: (reqs: any[]) => void) {
  const reqRef = collection(db, 'friendRequests');
  const q = query(reqRef, where('toUid', '==', uid), where('status', '==', 'pending'), limit(20));
  return onSnapshot(q, (snap) => {
    const reqs: any[] = [];
    snap.forEach((d) => reqs.push({ id: d.id, ...d.data() }));
    callback(reqs);
  }, (err) => {
    console.warn('Friend requests snapshot error:', err);
  });
}

export async function respondFriendRequest(requestId: string, fromUid: string, toUid: string, accept: boolean): Promise<void> {
  const reqRef = doc(db, 'friendRequests', requestId);
  if (accept) {
    // Save permanent friendship and immediately remove temporary request doc
    await addDoc(collection(db, 'friends'), {
      userA: fromUid,
      userB: toUid,
      createdAt: new Date().toISOString(),
    });
  }
  await deleteDoc(reqRef);
}

export function subscribeFriendsList(uid: string, callback: (friendUids: string[]) => void) {
  const friendsRef = collection(db, 'friends');
  const q1 = query(friendsRef, where('userA', '==', uid));
  const q2 = query(friendsRef, where('userB', '==', uid));

  const friendUids = new Set<string>();

  const unsub1 = onSnapshot(q1, (snap) => {
    snap.forEach((d) => {
      const data = d.data();
      friendUids.add(data.userB);
    });
    callback(Array.from(friendUids));
  }, (err) => console.warn('Friends list snapshot error 1:', err));

  const unsub2 = onSnapshot(q2, (snap) => {
    snap.forEach((d) => {
      const data = d.data();
      friendUids.add(data.userA);
    });
    callback(Array.from(friendUids));
  }, (err) => console.warn('Friends list snapshot error 2:', err));

  return () => {
    unsub1();
    unsub2();
  };
}

// Gifts System
export interface GiftData {
  id?: string;
  fromUid: string;
  fromNickname: string;
  toUid: string;
  type: 'pokemon' | 'item' | 'money';
  pokemon?: PokemonInstance;
  itemKey?: string;
  itemQty?: number;
  amount?: number;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export async function sendGiftToUser(gift: GiftData): Promise<void> {
  const giftRef = collection(db, 'gifts');
  const payload = sanitizeData({
    ...gift,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  await addDoc(giftRef, payload);
}

export function subscribeIncomingGifts(uid: string, callback: (gifts: GiftData[]) => void) {
  const giftsRef = collection(db, 'gifts');
  const q = query(giftsRef, where('toUid', '==', uid), where('status', '==', 'pending'), limit(20));
  return onSnapshot(q, (snap) => {
    const list: GiftData[] = [];
    snap.forEach((d) => list.push({ id: d.id, ...(d.data() as GiftData) }));
    callback(list);
  }, (err) => console.warn('Incoming gifts snapshot error:', err));
}

export async function acceptGift(gift: GiftData, recipientProfile: UserCloudData): Promise<UserCloudData> {
  if (!gift.id) return recipientProfile;
  const giftRef = doc(db, 'gifts', gift.id);

  const updated = { ...recipientProfile };
  if (gift.type === 'pokemon' && gift.pokemon) {
    updated.pcBox = [...updated.pcBox, gift.pokemon];
    if (!updated.pokedexCaught.includes(gift.pokemon.pokedexId)) {
      updated.pokedexCaught = [...updated.pokedexCaught, gift.pokemon.pokedexId];
    }
  } else if (gift.type === 'item' && gift.itemKey && gift.itemQty) {
    updated.inventory = {
      ...updated.inventory,
      [gift.itemKey]: (updated.inventory[gift.itemKey] || 0) + gift.itemQty,
    };
  } else if (gift.type === 'money' && gift.amount) {
    updated.money += gift.amount;
  }

  await syncUserToCloud(updated);
  // Immediately delete claimed gift document so temporary transfers never pile up
  await deleteDoc(giftRef).catch(() => {});
  return updated;
}

export async function declineGift(giftId: string): Promise<void> {
  if (!giftId) return;
  await deleteDoc(doc(db, 'gifts', giftId)).catch(() => {});
}

// System Logs disabled intentionally to avoid wasting Firestore storage/quota on temporary records
export async function addSystemLog(_type: string, _participants: string[], _detail: string) {
  return;
}

// Admin Events Management System


export async function fetchAllEvents(): Promise<GameEvent[]> {
  try {
    const eventsRef = collection(db, 'events');
    const snap = await getDocs(eventsRef);
    const list: GameEvent[] = [];
    snap.forEach((d) => {
      list.push({ ...(d.data() as Omit<GameEvent, 'id'>), id: d.id });
    });
    return list;
  } catch (e) {
    console.warn('Failed to fetch events from Firestore:', e);
    return [];
  }
}

export function subscribeToEvents(callback: (events: GameEvent[]) => void) {
  try {
    const eventsRef = collection(db, 'events');
    return onSnapshot(
      eventsRef,
      (snap) => {
        const list: GameEvent[] = [];
        const now = new Date().toISOString();
        snap.forEach((d) => {
          const data = d.data() as Omit<GameEvent, 'id'>;
          // Auto check active window if startDate/endDate exist
          let isActive = data.active;
          if (data.startDate && now < data.startDate) isActive = false;
          if (data.endDate && now > data.endDate) isActive = false;

          list.push({
            ...data,
            id: d.id,
            active: isActive,
          });
        });
        callback(list);
      },
      (err) => console.warn('Events snapshot error:', err)
    );
  } catch (e) {
    console.warn('Failed to subscribe to events:', e);
    return () => {};
  }
}

export async function saveGameEvent(event: Partial<GameEvent>): Promise<string> {
  const eventsRef = collection(db, 'events');
  const eventId = event.id || `event_${Date.now()}`;
  const docRef = doc(eventsRef, eventId);
  const payload = sanitizeData({
    ...event,
    id: eventId,
    updatedAt: new Date().toISOString(),
  });
  await setDoc(docRef, payload, { merge: true });
  return eventId;
}

export async function deleteGameEvent(eventId: string): Promise<void> {
  const docRef = doc(db, 'events', eventId);
  await deleteDoc(docRef);
}

// Online Presence System
export interface OnlinePresenceUser {
  uid: string;
  nickname: string;
  email?: string;
  lastSeen: number;
}

export async function updateUserPresence(userProfile: { uid: string; nickname: string; email?: string }): Promise<void> {
  if (!userProfile.uid) return;
  try {
    const presenceRef = doc(db, 'presence', userProfile.uid);
    await setDoc(
      presenceRef,
      {
        uid: userProfile.uid,
        nickname: userProfile.nickname || 'Treinador',
        email: userProfile.email || '',
        lastSeen: Date.now(),
      },
      { merge: true }
    );
  } catch (e) {
    console.warn('Presence update failed:', e);
  }
}

export async function deleteUserPresence(uid: string): Promise<void> {
  if (!uid) return;
  try {
    await deleteDoc(doc(db, 'presence', uid));
  } catch {
    // ignore cleanup failures when offline/closing tab
  }
}

export function subscribeOnlineUsers(callback: (users: OnlinePresenceUser[]) => void) {
  try {
    const presenceCol = query(collection(db, 'presence'), limit(50));
    return onSnapshot(
      presenceCol,
      (snap) => {
        const now = Date.now();
        const onlineUsers: OnlinePresenceUser[] = [];
        snap.forEach((d) => {
          const data = d.data() as OnlinePresenceUser;
          // Active in the last 3 minutes (matches lower-frequency 90s heartbeat)
          if (data && now - data.lastSeen < 180000) {
            onlineUsers.push(data);
          }
        });
        callback(onlineUsers);
      },
      (err) => console.warn('Online users presence error:', err)
    );
  } catch (e) {
    console.warn('Failed to subscribe to online users:', e);
    return () => {};
  }
}

// Global Broadcast Encounter System (Admin transmits next wild encounter to all or selected online players)
export async function setBroadcastEncounter(broadcast: {
  speciesId: number;
  speciesName: string;
  level: number;
  isShiny: boolean;
  adminEmail: string;
  targetPlayerIds?: string[];
  targetCount?: number;
}): Promise<void> {
  const systemDocRef = doc(db, 'system', 'broadcast_encounter');
  const payload: BroadcastEncounter = {
    speciesId: broadcast.speciesId,
    speciesName: broadcast.speciesName,
    level: Math.max(1, Math.min(100, broadcast.level)),
    isShiny: !!broadcast.isShiny,
    active: true,
    createdBy: broadcast.adminEmail,
    createdAt: new Date().toISOString(),
    broadcastNumber: Date.now(),
    targetPlayerIds: broadcast.targetPlayerIds || [],
    targetCount: broadcast.targetCount,
  };
  await setDoc(systemDocRef, sanitizeData(payload));
}

export async function clearBroadcastEncounter(): Promise<void> {
  const systemDocRef = doc(db, 'system', 'broadcast_encounter');
  await deleteDoc(systemDocRef).catch(() => {});
}

export function subscribeToBroadcastEncounter(callback: (encounter: BroadcastEncounter | null) => void) {
  try {
    const docRef = doc(db, 'system', 'broadcast_encounter');
    return onSnapshot(
      docRef,
      (snap) => {
        if (!snap.exists()) {
          callback(null);
          return;
        }
        const data = snap.data() as BroadcastEncounter;
        if (!data || !data.active) {
          callback(null);
          return;
        }
        callback({ ...data, id: snap.id });
      },
      (err) => console.warn('Broadcast encounter snapshot error:', err)
    );
  } catch (e) {
    console.warn('Failed to subscribe to broadcast encounter:', e);
    return () => {};
  }
}

// Missions System Management
export async function fetchMissions(): Promise<GameMission[]> {
  try {
    const missionsRef = collection(db, 'missions');
    const snap = await getDocs(missionsRef);
    const list: GameMission[] = [];
    snap.forEach((d) => {
      list.push({ ...(d.data() as Omit<GameMission, 'id'>), id: d.id });
    });
    return list;
  } catch (e) {
    console.warn('Failed to fetch missions:', e);
    return [];
  }
}

export function subscribeMissions(callback: (missions: GameMission[]) => void) {
  try {
    const missionsRef = collection(db, 'missions');
    return onSnapshot(
      missionsRef,
      (snap) => {
        const list: GameMission[] = [];
        snap.forEach((d) => {
          list.push({ ...(d.data() as Omit<GameMission, 'id'>), id: d.id });
        });
        callback(list);
      },
      (err) => console.warn('Missions snapshot error:', err)
    );
  } catch (e) {
    console.warn('Failed to subscribe to missions:', e);
    return () => {};
  }
}

export async function saveMission(mission: Partial<GameMission>): Promise<string> {
  const missionsRef = collection(db, 'missions');
  const missionId = mission.id || `mission_${Date.now()}`;
  const docRef = doc(missionsRef, missionId);
  const payload = sanitizeData({
    ...mission,
    id: missionId,
    active: mission.active !== undefined ? mission.active : true,
    createdAt: mission.createdAt || new Date().toISOString(),
  });
  await setDoc(docRef, payload, { merge: true });
  return missionId;
}

export async function deleteMission(missionId: string): Promise<void> {
  const docRef = doc(db, 'missions', missionId);
  await deleteDoc(docRef);
}

// ============================================================
// RAIDS SYSTEM (Co-op up to 10 players + Daily/Timed Admin Pool)
// ============================================================

export function subscribeRaidConfig(callback: (config: RaidDailyConfig | null) => void) {
  try {
    const configRef = doc(db, 'system', 'raid_config');
    return onSnapshot(
      configRef,
      (snap) => {
        if (!snap.exists()) {
          callback(null);
          return;
        }
        callback(snap.data() as RaidDailyConfig);
      },
      (err) => console.warn('Raid config snapshot error:', err)
    );
  } catch (e) {
    console.warn('Failed to subscribe to raid config:', e);
    return () => {};
  }
}

export async function saveRaidConfig(config: RaidDailyConfig): Promise<void> {
  const configRef = doc(db, 'system', 'raid_config');
  await setDoc(configRef, sanitizeData({ ...config, updatedAt: new Date().toISOString() }));
}

export async function clearRaidConfig(): Promise<void> {
  const configRef = doc(db, 'system', 'raid_config');
  await deleteDoc(configRef);
}

export function subscribeOpenRaids(callback: (raids: RaidRoom[]) => void) {
  try {
    const raidsRef = collection(db, 'raids');
    const q = query(raidsRef, where('status', '==', 'lobby'), limit(20));
    return onSnapshot(
      q,
      (snap) => {
        const list: RaidRoom[] = [];
        snap.forEach((d) => {
          list.push({ ...(d.data() as Omit<RaidRoom, 'id'>), id: d.id });
        });
        callback(list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
      },
      (err) => console.warn('Open raids snapshot error:', err)
    );
  } catch (e) {
    console.warn('Failed to subscribe to open raids:', e);
    return () => {};
  }
}

export function subscribeRaidRoom(raidId: string, callback: (raid: RaidRoom | null) => void) {
  const raidRef = doc(db, 'raids', raidId);
  return onSnapshot(
    raidRef,
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      callback({ ...(snap.data() as Omit<RaidRoom, 'id'>), id: snap.id });
    },
    (err) => console.warn('Raid room snapshot error:', err)
  );
}

export async function createRaidRoom(room: RaidRoom): Promise<void> {
  const raidRef = doc(db, 'raids', room.id);
  await setDoc(raidRef, sanitizeData(room));
}

export async function updateRaidRoom(raidId: string, partial: Partial<RaidRoom>): Promise<void> {
  const raidRef = doc(db, 'raids', raidId);
  await updateDoc(raidRef, sanitizeData({ ...partial, updatedAt: new Date().toISOString() }));
}

export async function fetchRaidRoom(raidId: string): Promise<RaidRoom | null> {
  const raidRef = doc(db, 'raids', raidId.trim().toUpperCase());
  const snap = await getDoc(raidRef);
  if (!snap.exists()) return null;
  return { ...(snap.data() as Omit<RaidRoom, 'id'>), id: snap.id };
}

export async function sendRaidInvite(invite: Omit<RaidInvite, 'id' | 'status' | 'createdAt'>): Promise<void> {
  await addDoc(collection(db, 'raidInvites'), sanitizeData({
    ...invite,
    status: 'pending',
    createdAt: new Date().toISOString(),
  }));
}

export function subscribeRaidInvites(uid: string, callback: (invites: RaidInvite[]) => void) {
  try {
    const ref = collection(db, 'raidInvites');
    const q = query(ref, where('toUid', '==', uid), where('status', '==', 'pending'), limit(15));
    return onSnapshot(
      q,
      (snap) => {
        const list: RaidInvite[] = [];
        snap.forEach((d) => {
          list.push({ ...(d.data() as Omit<RaidInvite, 'id'>), id: d.id });
        });
        callback(list);
      },
      (err) => console.warn('Raid invites snapshot error:', err)
    );
  } catch (e) {
    console.warn('Failed to subscribe to raid invites:', e);
    return () => {};
  }
}

export async function deleteRaidRoom(raidId: string): Promise<void> {
  if (!raidId) return;
  try {
    await deleteDoc(doc(db, 'raids', raidId));
  } catch {
    // already deleted
  }
}

export async function respondRaidInvite(inviteId: string, _status: 'accepted' | 'declined'): Promise<void> {
  // Always delete invite immediately once answered so nothing temporary stays in Firestore
  await deleteDoc(doc(db, 'raidInvites', inviteId)).catch(() => {});
}

export async function saveUserRaidState(
  uid: string,
  state: { raidCooldownUntil?: number; lockedRaidRoll?: RaidLockedRoll | null }
): Promise<void> {
  if (!uid) return;
  try {
    const userRef = doc(db, 'users', uid);
    await setDoc(userRef, sanitizeData(state), { merge: true });
  } catch (e) {
    console.warn('Failed to persist raid state to cloud:', e);
  }
}

// ============================================================
// STORAGE OPTIMIZER — Purges all temporary/obsolete Firestore docs
// ============================================================

export interface CleanupSummary {
  deletedTotal: number;
  breakdown: Record<string, number>;
}

export async function cleanupTemporaryFirestoreData(maxScan = 200): Promise<CleanupSummary> {
  const now = Date.now();
  const ONE_HOUR = 60 * 60 * 1000;
  const TWO_HOURS = 2 * ONE_HOUR;
  const THIRTY_MIN = 30 * 60 * 1000;
  const FIVE_MIN = 5 * 60 * 1000;

  const breakdown: Record<string, number> = {};
  let deletedTotal = 0;

  const deleteMatching = async (
    colName: string,
    shouldDelete: (data: Record<string, any>) => boolean
  ) => {
    try {
      const snap = await getDocs(query(collection(db, colName), limit(maxScan)));
      const targets: Promise<void>[] = [];
      snap.forEach((d) => {
        const data = d.data() || {};
        if (shouldDelete(data)) {
          targets.push(deleteDoc(doc(db, colName, d.id)).catch(() => {}));
        }
      });
      if (targets.length > 0) {
        await Promise.all(targets);
        breakdown[colName] = (breakdown[colName] || 0) + targets.length;
        deletedTotal += targets.length;
      }
    } catch (e) {
      console.warn(`Cleanup skipped for ${colName}:`, e);
    }
  };

  const toMs = (val: any): number => {
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
      const parsed = Date.parse(val);
      return Number.isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  };

  // 1. ALL logs (admin actions, gifts, trades — 100% useless)
  await deleteMatching('logs', () => true);

  // 2. Answered friendRequests & gifts
  await deleteMatching('friendRequests', (d) => d.status !== 'pending');
  await deleteMatching('gifts', (d) => d.status !== 'pending');

  // 3. Answered or expired raid invites (>30 min)
  await deleteMatching('raidInvites', (d) => {
    if (d.status !== 'pending') return true;
    const created = toMs(d.createdAt);
    return created > 0 && now - created > THIRTY_MIN;
  });

  // 4. Finished / cancelled / stale raids (>2h)
  await deleteMatching('raids', (d) => {
    if (d.status === 'finished' || d.status === 'cancelled') return true;
    const ts = toMs(d.updatedAt || d.createdAt);
    return ts > 0 && now - ts > TWO_HOURS;
  });

  // 5. Finished / stale PvP battles (>1h)
  await deleteMatching('pvp_battles', (d) => {
    if (d.status === 'finished') return true;
    const ts = toMs(d.updatedAt || d.createdAt);
    return ts > 0 && now - ts > ONE_HOUR;
  });

  // 6. Stale trade rooms (>1h)
  await deleteMatching('trades', (d) => {
    const ts = toMs(d.updatedAt || d.createdAt);
    return ts > 0 && now - ts > ONE_HOUR;
  });

  // 7. Old offline presence markers (>5 min)
  await deleteMatching('presence', (d) => {
    const last = toMs(d.lastSeen);
    return last === 0 || now - last > FIVE_MIN;
  });

  // 8. Inactive broadcast encounter doc
  try {
    const bcRef = doc(db, 'system', 'broadcast_encounter');
    const bcSnap = await getDoc(bcRef);
    if (bcSnap.exists() && !bcSnap.data()?.active) {
      await deleteDoc(bcRef);
      breakdown['system/broadcast'] = 1;
      deletedTotal += 1;
    }
  } catch {
    // ignore
  }

  return { deletedTotal, breakdown };
}

const AUTO_CLEANUP_LOCAL_KEY = 'FIREBASE_AUTO_CLEANUP_LAST_TS';
const AUTO_CLEANUP_GLOBAL_INTERVAL_MS = 30 * 60 * 1000; // 1 global sweep every 30 min across all players
const AUTO_CLEANUP_LOCAL_COOLDOWN_MS = 15 * 60 * 1000;

export async function maybeRunAutoFirestoreCleanup(): Promise<CleanupSummary | null> {
  try {
    const now = Date.now();
    const localLast = Number(localStorage.getItem(AUTO_CLEANUP_LOCAL_KEY) || '0');
    if (localLast > 0 && now - localLast < AUTO_CLEANUP_LOCAL_COOLDOWN_MS) {
      return null;
    }

    // Check single shared lock doc (costs just 1 read) so multiple players don't sweep simultaneously
    const metaRef = doc(db, 'system', 'cleanup_meta');
    const metaSnap = await getDoc(metaRef);
    const globalLast = metaSnap.exists() ? Number(metaSnap.data()?.lastRunAt || 0) : 0;

    localStorage.setItem(AUTO_CLEANUP_LOCAL_KEY, String(now));
    if (globalLast > 0 && now - globalLast < AUTO_CLEANUP_GLOBAL_INTERVAL_MS) {
      return null;
    }

    // Claim the sweep window and clean up a compact batch (max 80 docs per collection)
    await setDoc(metaRef, { lastRunAt: now }, { merge: true });
    return await cleanupTemporaryFirestoreData(80);
  } catch {
    return null;
  }
}

export const DEFAULT_BATTLE_PASS_VERSION = 'pikachu_s1_v2';

export async function fetchBattlePassVersion(): Promise<string> {
  try {
    const ref = doc(db, 'system', 'battle_pass_config');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const v = snap.data()?.version;
      if (typeof v === 'string' && v.startsWith('pikachu_s1_v2_')) return v;
    }
  } catch {
    // fallback to hardcoded default
  }
  return DEFAULT_BATTLE_PASS_VERSION;
}

export async function resetAllBattlePasses(): Promise<{ resetCount: number; version: string }> {
  const newVersion = `pikachu_s1_v2_${Date.now()}`;

  // 1. Bump global version doc so even offline or future-returning players reset automatically
  await setDoc(
    doc(db, 'system', 'battle_pass_config'),
    { version: newVersion, resetAt: new Date().toISOString() },
    { merge: true }
  );

  // 2. Immediately reset every existing user doc in Firestore
  let resetCount = 0;
  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    await Promise.all(
      usersSnap.docs.map(async (d) => {
        try {
          await updateDoc(doc(db, 'users', d.id), {
            battlePassVersion: newVersion,
            battlePassXp: 0,
            claimedBattlePassTiers: [],
            pendingBattlePassEncounters: [],
          });
          resetCount += 1;
        } catch {
          // ignore individual failure
        }
      })
    );
  } catch {
    // Version bump already guarantees reset on next login
  }

  return { resetCount, version: newVersion };
}




