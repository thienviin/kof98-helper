import { initializeApp, deleteApp, type FirebaseApp } from 'firebase/app';
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  setDoc,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, getFeatureNotes } from '../db/database';
import {
  OROCHI_BUILD_STORAGE_KEY,
  loadOrochiBuild,
  saveOrochiBuild,
  type OrochiBuild,
} from '../data/orochiPower';
import { getActiveFirebaseConfig, type FirebaseWebConfig } from './firebaseConfig';
import type { SavedTeam, UserFighterState } from '../types';

export type CloudSyncStatus =
  | 'unlinked'
  | 'unconfigured'
  | 'connecting'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'error';

export interface CloudSyncPayload {
  userRoster: UserFighterState[];
  savedTeams: SavedTeam[];
  featureNotes: Record<string, string>;
  orochiBuild: OrochiBuild;
  eventsLang: 'vi' | 'en';
}

interface CloudSyncDocument {
  schemaVersion: 1;
  updatedAt: number;
  updatedAtIso: string;
  deviceId: string;
  payload: CloudSyncPayload;
}

export interface CloudSyncState {
  status: CloudSyncStatus;
  syncKey: string | null;
  lastSyncedAt: string | null;
  error: string | null;
  hasPendingPush: boolean;
  configSource: 'env' | 'local' | 'none';
  projectId: string | null;
  deviceId: string;
}

const SYNC_KEY_STORAGE = 'kof98_helper_cloud_sync_key_v1';
const DEVICE_ID_STORAGE = 'kof98_helper_device_id_v1';
const PENDING_PUSH_STORAGE = 'kof98_helper_cloud_pending_v1';
const LAST_SYNCED_STORAGE = 'kof98_helper_cloud_last_synced_v1';
const EVENTS_LANG_KEY = 'kof98_helper_events_lang';
const COLLECTION_NAME = 'kof98_sync';
const DEBOUNCE_MS = 650;

// Bảng chữ cái không gây nhầm lẫn (loại bỏ 0/O, 1/I)
const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

type StateListener = (state: CloudSyncState) => void;
type RemoteApplyHandler = (payload: CloudSyncPayload) => Promise<void>;

let firebaseApp: FirebaseApp | null = null;
let firestoreDb: Firestore | null = null;
let activeConfigSignature = '';
let snapshotUnsub: Unsubscribe | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let isApplyingRemote = false;
let lastAppliedRemoteAt = 0;
let onlineListenersBound = false;
let remoteApplyHandler: RemoteApplyHandler | null = null;
const listeners = new Set<StateListener>();

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE);
    if (existing) return existing;
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    const id =
      'dev_' +
      Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    localStorage.setItem(DEVICE_ID_STORAGE, id);
    return id;
  } catch {
    return `dev_${Date.now().toString(36)}`;
  }
}

export function getSavedSyncKey(): string | null {
  try {
    const raw = localStorage.getItem(SYNC_KEY_STORAGE);
    return raw ? normalizeSyncKey(raw) : null;
  } catch {
    return null;
  }
}

function saveSyncKey(key: string | null): void {
  try {
    if (key) localStorage.setItem(SYNC_KEY_STORAGE, key);
    else localStorage.removeItem(SYNC_KEY_STORAGE);
  } catch {
    /* ignore */
  }
}

function getPendingFlag(): boolean {
  try {
    return localStorage.getItem(PENDING_PUSH_STORAGE) === '1';
  } catch {
    return false;
  }
}

function setPendingFlag(pending: boolean): void {
  try {
    if (pending) localStorage.setItem(PENDING_PUSH_STORAGE, '1');
    else localStorage.removeItem(PENDING_PUSH_STORAGE);
  } catch {
    /* ignore */
  }
}

function getSavedLastSynced(): string | null {
  try {
    return localStorage.getItem(LAST_SYNCED_STORAGE);
  } catch {
    return null;
  }
}

function setSavedLastSynced(iso: string | null): void {
  try {
    if (iso) localStorage.setItem(LAST_SYNCED_STORAGE, iso);
    else localStorage.removeItem(LAST_SYNCED_STORAGE);
  } catch {
    /* ignore */
  }
}

/** Tạo Sync Key ngẫu nhiên 16 ký tự (80-bit entropy): KOF-XXXX-XXXX-XXXX-XXXX */
export function generateSyncKey(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => KEY_ALPHABET[b % KEY_ALPHABET.length]);
  return `KOF-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}-${chars.slice(12, 16).join('')}`;
}

export function normalizeSyncKey(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = clean.startsWith('KOF') ? clean.slice(3) : clean;
  if (body.length < 16) return raw.trim().toUpperCase();
  return `KOF-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}-${body.slice(12, 16)}`;
}

export function isValidSyncKey(raw: string): boolean {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = clean.startsWith('KOF') ? clean.slice(3) : clean;
  return body.length >= 16;
}

/** Hash Sync Key bằng SHA-256 làm Firestore docId để chống đoán mò */
export async function hashSyncKeyToDocId(syncKey: string): Promise<string> {
  const normalized = normalizeSyncKey(syncKey);
  const data = new TextEncoder().encode(`kof98-sync-v1:${normalized}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

let currentState: CloudSyncState = (() => {
  const { config, source } = getActiveFirebaseConfig();
  const key = getSavedSyncKey();
  return {
    status: !config ? 'unconfigured' : key ? (navigator.onLine ? 'connecting' : 'offline') : 'unlinked',
    syncKey: key,
    lastSyncedAt: getSavedLastSynced(),
    error: null,
    hasPendingPush: getPendingFlag(),
    configSource: source,
    projectId: config?.projectId ?? null,
    deviceId: getOrCreateDeviceId(),
  };
})();

function emitState(patch: Partial<CloudSyncState>) {
  currentState = { ...currentState, ...patch };
  for (const fn of listeners) fn(currentState);
}

export function getCloudSyncState(): CloudSyncState {
  return currentState;
}

export function subscribeCloudSyncState(fn: StateListener): () => void {
  listeners.add(fn);
  fn(currentState);
  return () => listeners.delete(fn);
}

export function registerRemoteApplyHandler(handler: RemoteApplyHandler): void {
  remoteApplyHandler = handler;
}

/** Thu thập toàn bộ dữ liệu cá nhân cần đồng bộ (TUYỆT ĐỐI KHÔNG bao gồm API key AI) */
export async function collectLocalCloudPayload(): Promise<CloudSyncPayload> {
  const [userRoster, savedTeams, featureNotes] = await Promise.all([
    db.userRoster.toArray(),
    db.savedTeams.orderBy('updatedAt').reverse().toArray(),
    getFeatureNotes(),
  ]);
  const orochiBuild = loadOrochiBuild();
  const eventsLang = localStorage.getItem(EVENTS_LANG_KEY) === 'en' ? 'en' : 'vi';
  return {
    userRoster,
    savedTeams,
    featureNotes,
    orochiBuild,
    eventsLang,
  };
}

/** Áp dụng dữ liệu nhận từ Cloud xuống thiết bị hiện tại (không trigger push ngược) */
async function applyRemotePayloadSafely(payload: CloudSyncPayload): Promise<void> {
  isApplyingRemote = true;
  try {
    if (payload.orochiBuild && typeof payload.orochiBuild === 'object') {
      saveOrochiBuild(payload.orochiBuild, { silent: true });
      window.dispatchEvent(new CustomEvent('kof98:orochi-build-updated'));
    }
    if (payload.eventsLang === 'vi' || payload.eventsLang === 'en') {
      try {
        localStorage.setItem(EVENTS_LANG_KEY, payload.eventsLang);
      } catch {
        /* ignore */
      }
    }
    if (remoteApplyHandler) {
      await remoteApplyHandler(payload);
    } else {
      await db.transaction('rw', db.userRoster, db.savedTeams, db.kv, async () => {
        if (Array.isArray(payload.userRoster)) {
          await db.userRoster.clear();
          await db.userRoster.bulkPut(payload.userRoster);
        }
        if (Array.isArray(payload.savedTeams)) {
          await db.savedTeams.clear();
          await db.savedTeams.bulkPut(payload.savedTeams);
        }
        if (payload.featureNotes && typeof payload.featureNotes === 'object') {
          await db.kv.put({ key: 'featureNotes', value: payload.featureNotes });
        }
      });
    }
  } finally {
    // Giữ cờ chặn ngắn để mọi state effect liên đới không đẩy ngược lên cloud
    setTimeout(() => {
      isApplyingRemote = false;
    }, 150);
  }
}

async function ensureFirestore(): Promise<Firestore> {
  const { config, source } = getActiveFirebaseConfig();
  if (!config) {
    emitState({ status: 'unconfigured', configSource: 'none', projectId: null });
    throw new Error('Chưa cấu hình Firebase Firestore.');
  }
  const sig = `${config.projectId}:${config.apiKey}`;
  if (firestoreDb && activeConfigSignature === sig) {
    return firestoreDb;
  }
  if (snapshotUnsub) {
    snapshotUnsub();
    snapshotUnsub = null;
  }
  if (firebaseApp) {
    try {
      await deleteApp(firebaseApp);
    } catch {
      /* ignore */
    }
    firebaseApp = null;
    firestoreDb = null;
  }
  firebaseApp = initializeApp(config as FirebaseWebConfig, `kof98_sync_${Date.now()}`);
  firestoreDb = getFirestore(firebaseApp);
  activeConfigSignature = sig;
  emitState({ configSource: source, projectId: config.projectId });
  return firestoreDb;
}

function bindOnlineListeners() {
  if (onlineListenersBound || typeof window === 'undefined') return;
  onlineListenersBound = true;
  window.addEventListener('online', () => {
    const key = getSavedSyncKey();
    if (!key) return;
    if (getPendingFlag()) {
      void pushLocalToCloudNow();
    } else if (!snapshotUnsub) {
      void startRealtimeSyncIfLinked();
    } else {
      emitState({ status: 'synced', error: null });
    }
  });
  window.addEventListener('offline', () => {
    if (getSavedSyncKey()) {
      emitState({ status: 'offline' });
    }
  });
  window.addEventListener('kof98:local-data-changed', () => {
    notifyLocalDataChanged();
  });
}

async function attachSnapshotListener(syncKey: string): Promise<void> {
  if (snapshotUnsub) {
    snapshotUnsub();
    snapshotUnsub = null;
  }
  const fs = await ensureFirestore();
  const docId = await hashSyncKeyToDocId(syncKey);
  const ref = doc(fs, COLLECTION_NAME, docId);

  emitState({ status: navigator.onLine ? 'connecting' : 'offline', syncKey, error: null });

  snapshotUnsub = onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        if (navigator.onLine) emitState({ status: 'synced', error: null });
        return;
      }
      const data = snap.data() as Partial<CloudSyncDocument>;
      if (!data || !data.payload) return;

      const remoteUpdatedAt = typeof data.updatedAt === 'number' ? data.updatedAt : 0;
      const remoteIso = data.updatedAtIso || new Date(remoteUpdatedAt || Date.now()).toISOString();

      // Bỏ qua bản ghi do chính thiết bị này vừa đẩy lên
      if (data.deviceId === currentState.deviceId) {
        setSavedLastSynced(remoteIso);
        emitState({ status: 'synced', lastSyncedAt: remoteIso, error: null });
        return;
      }

      if (remoteUpdatedAt && remoteUpdatedAt <= lastAppliedRemoteAt) {
        emitState({ status: 'synced', lastSyncedAt: remoteIso, error: null });
        return;
      }

      lastAppliedRemoteAt = remoteUpdatedAt || Date.now();
      emitState({ status: 'syncing', error: null });
      void applyRemotePayloadSafely(data.payload)
        .then(() => {
          setSavedLastSynced(remoteIso);
          emitState({ status: 'synced', lastSyncedAt: remoteIso, error: null });
        })
        .catch((err) => {
          emitState({
            status: 'error',
            error: err instanceof Error ? err.message : 'Lỗi áp dụng dữ liệu từ Cloud.',
          });
        });
    },
    (err) => {
      const msg =
        err.code === 'permission-denied'
          ? 'Bị từ chối quyền Firestore. Hãy kiểm tra lại Firestore Security Rules.'
          : err.message || 'Mất kết nối đồng bộ Firestore.';
      emitState({ status: navigator.onLine ? 'error' : 'offline', error: msg });
    },
  );
}

/** Đẩy dữ liệu hiện tại lên Firestore ngay lập tức */
export async function pushLocalToCloudNow(): Promise<void> {
  const syncKey = getSavedSyncKey();
  if (!syncKey) return;
  if (!navigator.onLine) {
    setPendingFlag(true);
    emitState({ status: 'offline', hasPendingPush: true });
    return;
  }

  try {
    emitState({ status: 'syncing', error: null });
    const fs = await ensureFirestore();
    const docId = await hashSyncKeyToDocId(syncKey);
    const payload = await collectLocalCloudPayload();
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const docData: CloudSyncDocument = {
      schemaVersion: 1,
      updatedAt: now,
      updatedAtIso: nowIso,
      deviceId: currentState.deviceId,
      payload,
    };
    // Firestore không chấp nhận giá trị `undefined` (VD: favoritedAt: undefined trong IndexedDB)
    const sanitized = JSON.parse(JSON.stringify(docData)) as CloudSyncDocument;
    await setDoc(doc(fs, COLLECTION_NAME, docId), sanitized);
    setPendingFlag(false);
    setSavedLastSynced(nowIso);
    emitState({ status: 'synced', lastSyncedAt: nowIso, hasPendingPush: false, error: null });
  } catch (err) {
    if (!navigator.onLine) {
      setPendingFlag(true);
      emitState({ status: 'offline', hasPendingPush: true });
      return;
    }
    const msg = err instanceof Error ? err.message : 'Không thể đẩy dữ liệu lên Cloud.';
    setPendingFlag(true);
    emitState({ status: 'error', hasPendingPush: true, error: msg });
    throw err;
  }
}

/**
 * Gọi mỗi khi dữ liệu cá nhân trên thiết bị thay đổi (có debounce 650ms & chống vòng lặp).
 */
export function notifyLocalDataChanged(): void {
  if (isApplyingRemote) return;
  const syncKey = getSavedSyncKey();
  if (!syncKey) return;
  const { config } = getActiveFirebaseConfig();
  if (!config) return;

  setPendingFlag(true);
  if (!navigator.onLine) {
    emitState({ status: 'offline', hasPendingPush: true });
    return;
  }

  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void pushLocalToCloudNow().catch(() => {
      /* trạng thái lỗi đã được cập nhật trong emitState */
    });
  }, DEBOUNCE_MS);
}

/** Tự động khởi động lắng nghe real-time khi mở app nếu đã từng liên kết Sync Key */
export async function startRealtimeSyncIfLinked(): Promise<void> {
  bindOnlineListeners();
  const { config, source } = getActiveFirebaseConfig();
  const syncKey = getSavedSyncKey();

  if (!config) {
    emitState({
      status: 'unconfigured',
      configSource: 'none',
      projectId: null,
      syncKey,
    });
    return;
  }
  if (!syncKey) {
    emitState({
      status: 'unlinked',
      configSource: source,
      projectId: config.projectId,
      syncKey: null,
    });
    return;
  }

  try {
    await attachSnapshotListener(syncKey);
    if (getPendingFlag() && navigator.onLine) {
      await pushLocalToCloudNow();
    }
  } catch (err) {
    emitState({
      status: navigator.onLine ? 'error' : 'offline',
      error: err instanceof Error ? err.message : 'Không kết nối được Firestore.',
    });
  }
}

/** Tạo Sync Key mới, đẩy toàn bộ dữ liệu hiện tại lên Cloud và bật đồng bộ 2 chiều */
export async function createNewCloudSyncKey(): Promise<string> {
  bindOnlineListeners();
  const newKey = generateSyncKey();
  saveSyncKey(newKey);
  emitState({ syncKey: newKey, error: null });
  await pushLocalToCloudNow();
  await attachSnapshotListener(newKey);
  return newKey;
}

/**
 * Liên kết với Sync Key có sẵn:
 * - mode === 'pull': tải dữ liệu từ Cloud ghi đè máy này
 * - mode === 'push': đẩy dữ liệu máy này ghi đè lên Cloud
 */
export async function linkWithSyncKey(
  rawKey: string,
  mode: 'pull' | 'push',
): Promise<{ pulled: boolean; updatedAtIso: string | null }> {
  bindOnlineListeners();
  if (!isValidSyncKey(rawKey)) {
    throw new Error('Sync Key cần ít nhất 16 ký tự chữ & số (VD: KOF-ABCD-1234-EFGH-5678).');
  }
  const normalized = normalizeSyncKey(rawKey);
  const fs = await ensureFirestore();
  const docId = await hashSyncKeyToDocId(normalized);
  const ref = doc(fs, COLLECTION_NAME, docId);

  emitState({ status: 'syncing', error: null });

  if (mode === 'pull') {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      emitState({ status: getSavedSyncKey() ? 'synced' : 'unlinked' });
      throw new Error(
        'Không tìm thấy dữ liệu trên Cloud cho Sync Key này. Hãy kiểm tra lại mã hoặc chọn "Đẩy dữ liệu máy này lên".',
      );
    }
    const data = snap.data() as Partial<CloudSyncDocument>;
    if (!data?.payload) {
      throw new Error('Dữ liệu Cloud không hợp lệ.');
    }
    saveSyncKey(normalized);
    lastAppliedRemoteAt = typeof data.updatedAt === 'number' ? data.updatedAt : Date.now();
    await applyRemotePayloadSafely(data.payload);
    const iso = data.updatedAtIso || new Date().toISOString();
    setSavedLastSynced(iso);
    setPendingFlag(false);
    await attachSnapshotListener(normalized);
    emitState({ status: 'synced', syncKey: normalized, lastSyncedAt: iso, hasPendingPush: false });
    return { pulled: true, updatedAtIso: iso };
  } else {
    saveSyncKey(normalized);
    await pushLocalToCloudNow();
    await attachSnapshotListener(normalized);
    return { pulled: false, updatedAtIso: currentState.lastSyncedAt };
  }
}

/** Đồng bộ thủ công (đẩy thay đổi chờ nếu có, hoặc kéo mới nhất từ Cloud) */
export async function manualSyncNow(): Promise<'pushed' | 'pulled' | 'noop'> {
  const syncKey = getSavedSyncKey();
  if (!syncKey) throw new Error('Chưa liên kết Sync Key.');
  if (!navigator.onLine) {
    emitState({ status: 'offline' });
    throw new Error('Thiết bị đang offline. Dữ liệu sẽ tự đồng bộ khi có mạng.');
  }
  if (getPendingFlag()) {
    await pushLocalToCloudNow();
    return 'pushed';
  }
  const fs = await ensureFirestore();
  const docId = await hashSyncKeyToDocId(syncKey);
  emitState({ status: 'syncing', error: null });
  const snap = await getDoc(doc(fs, COLLECTION_NAME, docId));
  if (!snap.exists()) {
    await pushLocalToCloudNow();
    return 'pushed';
  }
  const data = snap.data() as Partial<CloudSyncDocument>;
  const iso = data.updatedAtIso || new Date().toISOString();
  if (data.payload && data.deviceId !== currentState.deviceId) {
    lastAppliedRemoteAt = typeof data.updatedAt === 'number' ? data.updatedAt : Date.now();
    await applyRemotePayloadSafely(data.payload);
    setSavedLastSynced(iso);
    emitState({ status: 'synced', lastSyncedAt: iso, error: null });
    return 'pulled';
  }
  setSavedLastSynced(iso);
  emitState({ status: 'synced', lastSyncedAt: iso, error: null });
  return 'noop';
}

/** Ngắt liên kết Sync Key trên thiết bị này (giữ nguyên dữ liệu cục bộ) */
export function unlinkCloudSync(): void {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  if (snapshotUnsub) {
    snapshotUnsub();
    snapshotUnsub = null;
  }
  saveSyncKey(null);
  setPendingFlag(false);
  setSavedLastSynced(null);
  lastAppliedRemoteAt = 0;
  const { config, source } = getActiveFirebaseConfig();
  emitState({
    status: config ? 'unlinked' : 'unconfigured',
    syncKey: null,
    lastSyncedAt: null,
    hasPendingPush: false,
    error: null,
    configSource: source,
    projectId: config?.projectId ?? null,
  });
}

export function refreshFirebaseConfigState(): void {
  const { config, source } = getActiveFirebaseConfig();
  const key = getSavedSyncKey();
  emitState({
    configSource: source,
    projectId: config?.projectId ?? null,
    status: !config ? 'unconfigured' : key ? (navigator.onLine ? 'connecting' : 'offline') : 'unlinked',
    error: null,
  });
  if (config && key) {
    void startRealtimeSyncIfLinked();
  }
}

export const SYNCED_LOCAL_KEYS = [OROCHI_BUILD_STORAGE_KEY, EVENTS_LANG_KEY] as const;
