import { create } from 'zustand';
import {
  db,
  getFeatureNotes,
  getStoredManifest,
  getStoredSeason,
  getStoredStrikerRules,
  saveFeatureNote,
} from '../db/database';
import { checkAndSyncData } from '../services/syncService';
import {
  notifyLocalDataChanged,
  registerRemoteApplyHandler,
  startRealtimeSyncIfLinked,
  type CloudSyncPayload,
} from '../services/cloudSyncService';
import type {
  AppBackup,
  Article,
  Fighter,
  GameFeature,
  SavedTeam,
  Striker,
  SyncStatus,
  UserFighterState,
  VersionManifest,
} from '../types';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

interface AppState {
  ready: boolean;
  syncStatus: SyncStatus;
  syncMessage: string;
  lastCheckedAt: string | null;
  manifest: VersionManifest | null;

  fighters: Fighter[];
  strikers: Striker[];
  strikerRules: Omit<Article, 'id' | 'sourceUrl'> | null;
  features: GameFeature[];
  knowledge: Article[];
  season: Article | null;

  userRoster: Record<string, UserFighterState>;
  savedTeams: SavedTeam[];
  featureNotes: Record<string, string>;
  compareIds: string[];

  toast: ToastMessage | null;

  init: () => Promise<void>;
  refreshFromNetwork: (force?: boolean) => Promise<void>;
  upsertFighterState: (fighterId: string, patch: Partial<UserFighterState>) => Promise<void>;
  saveTeam: (team: SavedTeam) => Promise<void>;
  deleteTeam: (teamId: string) => Promise<void>;
  setFeatureNote: (featureId: string, note: string) => Promise<void>;
  toggleCompare: (fighterId: string) => void;
  clearCompare: () => void;
  exportBackup: () => AppBackup;
  importBackup: (backup: AppBackup) => Promise<void>;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  clearToast: () => void;
}

export function createDefaultRosterEntry(fighterId: string): UserFighterState {
  return {
    fighterId,
    owned: false,
    favorite: false,
    status: 'none',
    stars: 4,
    gates: 0,
    weaponMax: false,
    backSoulLevel: 0,
    badge: '',
    book: '',
    serverDiffNote: '',
    updatedAt: new Date().toISOString(),
  };
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

async function readAllFromDb() {
  const [
    fighters,
    strikers,
    strikerRules,
    features,
    knowledge,
    season,
    manifest,
    rosterArr,
    teams,
    featureNotes,
    lastCheckRow,
  ] = await Promise.all([
    db.fighters.toArray(),
    db.strikers.toArray(),
    getStoredStrikerRules(),
    db.features.toArray(),
    db.knowledge.toArray(),
    getStoredSeason(),
    getStoredManifest(),
    db.userRoster.toArray(),
    db.savedTeams.orderBy('updatedAt').reverse().toArray(),
    getFeatureNotes(),
    db.kv.get('lastCheckedAt'),
  ]);

  const userRoster: Record<string, UserFighterState> = {};
  for (const r of rosterArr) userRoster[r.fighterId] = r;

  return {
    fighters,
    strikers,
    strikerRules,
    features,
    knowledge,
    season,
    manifest,
    userRoster,
    savedTeams: teams,
    featureNotes,
    lastCheckedAt: (lastCheckRow?.value as string) ?? null,
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  syncStatus: 'idle',
  syncMessage: '',
  lastCheckedAt: null,
  manifest: null,

  fighters: [],
  strikers: [],
  strikerRules: null,
  features: [],
  knowledge: [],
  season: null,

  userRoster: {},
  savedTeams: [],
  featureNotes: {},
  compareIds: [],
  toast: null,

  showToast: (text, tone = 'info') => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: { id: Date.now(), text, tone } });
    toastTimer = setTimeout(() => set({ toast: null }), 3800);
  },

  clearToast: () => set({ toast: null }),

  init: async () => {
    if (get().ready) return;
    // 1. Immediately hydrate from IndexedDB for instant offline load
    const local = await readAllFromDb();
    set({ ...local, ready: local.fighters.length > 0 });

    // 2. Auto check & sync from network in background (or wait if first run)
    set({ syncStatus: 'checking', syncMessage: 'Đang kiểm tra dữ liệu mới...' });
    const result = await checkAndSyncData(false);
    const updated = await readAllFromDb();

    set({
      ...updated,
      ready: true,
      syncStatus: result.status,
      syncMessage: result.message,
    });

    if (result.status === 'updated' && local.fighters.length > 0) {
      get().showToast(result.message, 'success');
    }

    // 3. Register real-time Cloud Sync handler & auto-connect if Sync Key exists
    registerRemoteApplyHandler(async (payload: CloudSyncPayload) => {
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
      const refreshed = await readAllFromDb();
      set({
        userRoster: refreshed.userRoster,
        savedTeams: refreshed.savedTeams,
        featureNotes: refreshed.featureNotes,
      });
      get().showToast('Đã đồng bộ dữ liệu mới từ thiết bị khác!', 'info');
    });
    void startRealtimeSyncIfLinked();
  },

  refreshFromNetwork: async (force = false) => {
    set({ syncStatus: 'checking', syncMessage: 'Đang kiểm tra bản cập nhật...' });
    const result = await checkAndSyncData(force);
    const updated = await readAllFromDb();
    set({
      ...updated,
      syncStatus: result.status,
      syncMessage: result.message,
    });
    if (result.status === 'updated') {
      get().showToast(result.message, 'success');
    } else if (result.status === 'up-to-date') {
      get().showToast('Dữ liệu đang ở bản mới nhất!', 'info');
    } else if (result.status === 'offline') {
      get().showToast('Không có mạng — đang dùng dữ liệu offline.', 'warning');
    } else {
      get().showToast(result.message, 'warning');
    }
  },

  upsertFighterState: async (fighterId, patch) => {
    const prev = get().userRoster[fighterId] ?? createDefaultRosterEntry(fighterId);
    const next: UserFighterState = {
      ...prev,
      ...patch,
      fighterId,
      updatedAt: new Date().toISOString(),
    };
    if (patch.favorite === true && !prev.favorite) {
      next.favoritedAt = new Date().toISOString();
    } else if (patch.favorite === false) {
      next.favoritedAt = undefined;
    }
    if (patch.status === 'owned' || patch.status === 'building') {
      next.owned = true;
    } else if (patch.status === 'none' || patch.status === 'target') {
      next.owned = false;
    } else if (patch.owned === false) {
      if (next.status === 'owned' || next.status === 'building') next.status = 'none';
    } else if (patch.owned === true && next.status === 'none') {
      next.status = 'owned';
    }
    await db.userRoster.put(next);
    set((s) => ({ userRoster: { ...s.userRoster, [fighterId]: next } }));
    notifyLocalDataChanged();
  },

  saveTeam: async (team) => {
    const updated: SavedTeam = { ...team, updatedAt: new Date().toISOString() };
    await db.savedTeams.put(updated);
    const teams = await db.savedTeams.orderBy('updatedAt').reverse().toArray();
    set({ savedTeams: teams });
    get().showToast(`Đã lưu đội hình "${updated.name}"`, 'success');
    notifyLocalDataChanged();
  },

  deleteTeam: async (teamId) => {
    await db.savedTeams.delete(teamId);
    const teams = await db.savedTeams.orderBy('updatedAt').reverse().toArray();
    set({ savedTeams: teams });
    get().showToast('Đã xóa đội hình.', 'info');
    notifyLocalDataChanged();
  },

  setFeatureNote: async (featureId, note) => {
    await saveFeatureNote(featureId, note);
    const notes = await getFeatureNotes();
    set({ featureNotes: notes });
    notifyLocalDataChanged();
  },

  toggleCompare: (fighterId) => {
    const cur = get().compareIds;
    if (cur.includes(fighterId)) {
      set({ compareIds: cur.filter((id) => id !== fighterId) });
      return;
    }
    if (cur.length >= 4) {
      get().showToast('Chỉ so sánh tối đa 4 võ sĩ cùng lúc.', 'warning');
      return;
    }
    set({ compareIds: [...cur, fighterId] });
    get().showToast(`Đã thêm vào So sánh (${cur.length + 1}/4).`, 'success');
  },

  clearCompare: () => set({ compareIds: [] }),

  exportBackup: () => {
    const { userRoster, savedTeams, featureNotes } = get();
    return {
      app: 'kof98-companion',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      userRoster: Object.values(userRoster),
      savedTeams,
      featureNotes,
    };
  },

  importBackup: async (backup) => {
    if (!backup || backup.app !== 'kof98-companion') {
      throw new Error("File backup không đúng định dạng KOF'98 Helper.");
    }
    await db.transaction('rw', db.userRoster, db.savedTeams, db.kv, async () => {
      if (Array.isArray(backup.userRoster)) {
        await db.userRoster.clear();
        await db.userRoster.bulkPut(backup.userRoster);
      }
      if (Array.isArray(backup.savedTeams)) {
        await db.savedTeams.clear();
        await db.savedTeams.bulkPut(backup.savedTeams);
      }
      if (backup.featureNotes && typeof backup.featureNotes === 'object') {
        await db.kv.put({ key: 'featureNotes', value: backup.featureNotes });
      }
    });
    const refreshed = await readAllFromDb();
    set({ ...refreshed });
    get().showToast('Khôi phục dữ liệu cá nhân thành công!', 'success');
    notifyLocalDataChanged();
  },
}));
