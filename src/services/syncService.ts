import { db, getStoredManifest } from '../db/database';
import type {
  Article,
  Fighter,
  GameFeature,
  StrikersPayload,
  VersionManifest,
} from '../types';

const DATA_BASE = './data';

async function fetchJson<T>(file: string, cacheBust = ''): Promise<T> {
  const url = `${DATA_BASE}/${file}${cacheBust ? `?v=${encodeURIComponent(cacheBust)}` : ''}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Không tải được ${file} (HTTP ${res.status})`);
  return (await res.json()) as T;
}

export interface SyncResult {
  status: 'updated' | 'up-to-date' | 'offline' | 'error';
  manifest: VersionManifest | null;
  updatedParts: string[];
  message: string;
}

export async function checkAndSyncData(force = false): Promise<SyncResult> {
  const localManifest = await getStoredManifest();

  if (!navigator.onLine) {
    return {
      status: 'offline',
      manifest: localManifest,
      updatedParts: [],
      message: localManifest
        ? 'Đang dùng dữ liệu offline đã lưu.'
        : 'Chưa có mạng và chưa có dữ liệu cache.',
    };
  }

  try {
    const bust = `${Date.now()}`;
    const remote = await fetchJson<VersionManifest>('version.json', bust);
    const updatedParts: string[] = [];

    const needsFighters =
      force || !localManifest || localManifest.hashes.fighters !== remote.hashes.fighters;
    const needsStrikers =
      force || !localManifest || localManifest.hashes.strikers !== remote.hashes.strikers;
    const needsFeatures =
      force || !localManifest || localManifest.hashes.features !== remote.hashes.features;
    const needsKnowledge =
      force || !localManifest || localManifest.hashes.knowledge !== remote.hashes.knowledge;
    const needsSeason =
      force || !localManifest || localManifest.hashes.season !== remote.hashes.season;

    if (
      !needsFighters &&
      !needsStrikers &&
      !needsFeatures &&
      !needsKnowledge &&
      !needsSeason
    ) {
      await db.kv.put({ key: 'lastCheckedAt', value: new Date().toISOString() });
      return {
        status: 'up-to-date',
        manifest: localManifest,
        updatedParts: [],
        message: 'Dữ liệu đã ở bản mới nhất.',
      };
    }

    const tasks: Promise<void>[] = [];

    if (needsFighters) {
      tasks.push(
        fetchJson<Fighter[]>('fighters.json', remote.hashes.fighters).then(async (rows) => {
          await db.transaction('rw', db.fighters, async () => {
            await db.fighters.clear();
            await db.fighters.bulkPut(rows);
          });
          updatedParts.push(`${rows.length} võ sĩ`);
        })
      );
    }

    if (needsStrikers) {
      tasks.push(
        fetchJson<StrikersPayload>('strikers.json', remote.hashes.strikers).then(async (payload) => {
          await db.transaction('rw', db.strikers, db.kv, async () => {
            await db.strikers.clear();
            await db.strikers.bulkPut(payload.items || []);
            if (payload.rules) {
              await db.kv.put({ key: 'strikerRules', value: payload.rules });
            }
          });
          updatedParts.push(`${payload.items?.length || 0} viện trợ`);
        })
      );
    }

    if (needsFeatures) {
      tasks.push(
        fetchJson<GameFeature[]>('features.json', remote.hashes.features).then(async (rows) => {
          await db.transaction('rw', db.features, async () => {
            await db.features.clear();
            await db.features.bulkPut(rows);
          });
          updatedParts.push(`${rows.length} tính năng`);
        })
      );
    }

    if (needsKnowledge) {
      tasks.push(
        fetchJson<Article[]>('knowledge.json', remote.hashes.knowledge).then(async (rows) => {
          await db.transaction('rw', db.knowledge, async () => {
            await db.knowledge.clear();
            await db.knowledge.bulkPut(rows);
          });
          updatedParts.push(`${rows.length} bài kiến thức`);
        })
      );
    }

    if (needsSeason) {
      tasks.push(
        fetchJson<Article | null>('season.json', remote.hashes.season).then(async (season) => {
          if (season) {
            await db.kv.put({ key: 'season', value: season });
            updatedParts.push('Mùa S2');
          }
        })
      );
    }

    await Promise.all(tasks);
    await db.kv.put({ key: 'manifest', value: remote });
    await db.kv.put({ key: 'lastCheckedAt', value: new Date().toISOString() });

    return {
      status: 'updated',
      manifest: remote,
      updatedParts,
      message: `Đã đồng bộ: ${updatedParts.join(', ')}.`,
    };
  } catch (err) {
    return {
      status: 'error',
      manifest: localManifest,
      updatedParts: [],
      message: err instanceof Error ? err.message : 'Lỗi kiểm tra cập nhật.',
    };
  }
}
