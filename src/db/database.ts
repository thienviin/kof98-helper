import Dexie, { type Table } from 'dexie';
import type {
  Article,
  Fighter,
  GameFeature,
  SavedTeam,
  Striker,
  UserFighterState,
  VersionManifest,
} from '../types';

export interface KVEntry<T = unknown> {
  key: string;
  value: T;
}

class KofDatabase extends Dexie {
  kv!: Table<KVEntry, string>;
  fighters!: Table<Fighter, string>;
  strikers!: Table<Striker, string>;
  features!: Table<GameFeature, string>;
  knowledge!: Table<Article, string>;
  // Personal user data — NEVER touched by wiki auto-sync!
  userRoster!: Table<UserFighterState, string>;
  savedTeams!: Table<SavedTeam, string>;

  constructor() {
    super('kof98_companion_db');
    this.version(1).stores({
      kv: 'key',
      fighters: 'id, rarity, role, releaseDate, season, soulType',
      strikers: 'id, role',
      features: 'id, category, unlockDay, unlockLevel',
      knowledge: 'id',
      userRoster: 'fighterId, owned, favorite, status',
      savedTeams: 'id, mode, updatedAt',
    });
  }
}

export const db = new KofDatabase();

export async function getStoredManifest(): Promise<VersionManifest | null> {
  const row = await db.kv.get('manifest');
  return (row?.value as VersionManifest) ?? null;
}

export async function getStoredSeason(): Promise<Article | null> {
  const row = await db.kv.get('season');
  return (row?.value as Article) ?? null;
}

export async function getStoredStrikerRules(): Promise<Omit<Article, 'id' | 'sourceUrl'> | null> {
  const row = await db.kv.get('strikerRules');
  return (row?.value as Omit<Article, 'id' | 'sourceUrl'>) ?? null;
}

export async function getFeatureNotes(): Promise<Record<string, string>> {
  const row = await db.kv.get('featureNotes');
  return (row?.value as Record<string, string>) ?? {};
}

export async function saveFeatureNote(featureId: string, note: string): Promise<void> {
  const cur = await getFeatureNotes();
  if (note.trim()) cur[featureId] = note;
  else delete cur[featureId];
  await db.kv.put({ key: 'featureNotes', value: cur });
}
