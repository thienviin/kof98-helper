export type Rarity = 'LR' | 'UR' | 'SR' | 'R' | 'N';
export type FighterRole = 'da' | 've' | 'ki' | 'unknown';

export interface FighterFate {
  name: string;
  description: string;
  type: 'team' | 'weapon' | 'badge' | 'book' | 'equip';
  partners: string[];
}

export interface FighterSkill {
  tier: string;
  name: string;
  effects: string[];
  scaling: string;
}

export interface BackSoulTier {
  star: number;
  text: string;
}

export interface Fighter {
  id: string;
  rarity: Rarity;
  nameVi: string;
  nameZh: string;
  role: FighterRole;
  releaseDate: string;
  releaseRaw: string;
  source: string;
  sourceRule: string;
  voiceActor: string;
  fightingStyle: string;
  quote: string;
  bio: string;
  season: string;
  characterTags: string[];
  skillTags: string[];
  soulType: string;
  soulDesc: string;
  fates: FighterFate[];
  hiddenFates: string[];
  hiddenFateNote: string;
  skills: FighterSkill[];
  backSoul: BackSoulTier[];
  imageUrl: string;
  gallery: string[];
  sourceUrl: string;
  contentHash: string;
}

export interface StrikerTiers {
  white: string;
  green: string;
  blue: string;
  purple: string;
  orange: string;
  red: string;
}

export interface Striker {
  id: string;
  nameVi: string;
  skillName: string;
  role: FighterRole;
  triggerCondition: string;
  tiers: StrikerTiers;
  imageUrl: string;
  sourceUrl: string;
}

export interface ArticleSection {
  heading: string;
  lines: string[];
}

export interface Article {
  id: string;
  title: string;
  summary: string;
  sections: ArticleSection[];
  images: string[];
  sourceUrl: string;
}

export interface StrikersPayload {
  items: Striker[];
  rules: Omit<Article, 'id' | 'sourceUrl'> | null;
}

export type FeatureCategory = 'power' | 'mode' | 'other';

export interface GameFeature {
  id: string;
  category: FeatureCategory;
  nameVi: string;
  nameZh: string;
  unlockDay: number | null;
  unlockLevel: number | null;
  imageUrl: string;
  summary: string;
  sections: ArticleSection[];
  images: string[];
  sourceUrl: string;
}

export interface VersionManifest {
  version: string;
  source: string;
  excluded: string[];
  counts: {
    fighters: number;
    lr: number;
    ur: number;
    sr: number;
    r?: number;
    n?: number;
    strikers: number;
    features: number;
    knowledge: number;
    hasSeason: boolean;
  };
  hashes: {
    fighters: string;
    strikers: string;
    features: string;
    knowledge: string;
    season: string;
  };
}

export interface UserFighterState {
  fighterId: string;
  owned: boolean;
  favorite: boolean;
  favoritedAt?: string;
  status: 'none' | 'owned' | 'building' | 'target';
  stars: number; // 1..7
  gates: number; // 0..8 (Bát môn)
  rankIndex?: number; // 0..23 (Trắng -> Đỏ +4)
  weaponMax: boolean;
  backSoulLevel: number; // 0..5
  badge: string;
  book: string;
  serverDiffNote: string;
  updatedAt: string;
}

export interface SavedTeam {
  id: string;
  name: string;
  mode: 'PVP' | 'PVE' | 'Boss' | 'Khác';
  slots: (string | null)[]; // 6 main slots: 0..2 front, 3..5 back
  strikers: (string | null)[]; // 3 striker slots
  notes: string;
  updatedAt: string;
}

export interface AppBackup {
  app: 'kof98-companion';
  schemaVersion: 1;
  exportedAt: string;
  userRoster: UserFighterState[];
  savedTeams: SavedTeam[];
  featureNotes: Record<string, string>;
}

export type SyncStatus = 'idle' | 'checking' | 'updating' | 'updated' | 'up-to-date' | 'offline' | 'error';

export const ROLE_META: Record<FighterRole, { label: string; short: string; color: string; bg: string; border: string }> = {
  da: {
    label: 'Hệ Đả',
    short: 'ĐẢ',
    color: 'text-[#FF785A]',
    bg: 'bg-[#F05A3E]/15',
    border: 'border-[#F05A3E]/40',
  },
  ve: {
    label: 'Hệ Vệ',
    short: 'VỆ',
    color: 'text-[#55C7F2]',
    bg: 'bg-[#2EA8D9]/15',
    border: 'border-[#2EA8D9]/40',
  },
  ki: {
    label: 'Hệ Kĩ',
    short: 'KĨ',
    color: 'text-[#C888FF]',
    bg: 'bg-[#A855F7]/15',
    border: 'border-[#A855F7]/40',
  },
  unknown: {
    label: 'Chưa rõ',
    short: '?',
    color: 'text-slate-400',
    bg: 'bg-slate-500/15',
    border: 'border-slate-500/30',
  },
};

export const APTITUDE_LABEL: Record<Rarity, string> = {
  LR: 'Tư chất 15',
  UR: 'Tư chất 14',
  SR: 'Tư chất 13',
  R: 'Tư chất 12',
  N: 'Tư chất 11',
};

export const APTITUDE_SHORT: Record<Rarity, string> = {
  LR: 'TC 15',
  UR: 'TC 14',
  SR: 'TC 13',
  R: 'TC 12',
  N: 'TC 11',
};

export const APTITUDE_NUM: Record<Rarity, string> = {
  LR: '15',
  UR: '14',
  SR: '13',
  R: '12',
  N: '11',
};

export const RARITY_META: Record<Rarity, { label: string; badge: string }> = {
  LR: {
    label: 'Tư chất 15',
    badge: 'bg-gradient-to-r from-[#D4A843] to-[#E04038] text-[#0B0D12] font-black',
  },
  UR: {
    label: 'Tư chất 14',
    badge: 'bg-gradient-to-r from-[#A855F7] to-[#F59E0B] text-white font-black',
  },
  SR: {
    label: 'Tư chất 13',
    badge: 'bg-gradient-to-r from-[#38BDF8] to-[#6366F1] text-white font-black',
  },
  R: {
    label: 'Tư chất 12',
    badge: 'bg-gradient-to-r from-[#10B981] to-[#0D9488] text-white font-black',
  },
  N: {
    label: 'Tư chất 11',
    badge: 'bg-gradient-to-r from-[#64748B] to-[#475569] text-white font-black',
  },
};
