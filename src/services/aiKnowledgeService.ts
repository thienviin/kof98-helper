import { normalizeStr } from '../utils/teamAnalysis';
import {
  OROCHI_ELEMENTS,
  getActiveTalents,
  loadOrochiBuild,
  type OrochiElement,
} from '../data/orochiPower';

export type KnowledgeCategory =
  | 'orochi-power'
  | 'server-diff'
  | 'fighter-note'
  | 'mechanic'
  | 'video-summary'
  | 'glossary'
  | 'other';

export interface VerifiedKnowledgeItem {
  id: string;
  category: KnowledgeCategory | string;
  keywords: string[];
  title: string;
  content: string;
  note?: string;
  source: string;
  sourceUrl?: string;
  isCustom?: boolean;
}

export interface TrustedSource {
  id: string;
  name: string;
  type: 'youtube' | 'wiki' | 'official' | 'community';
  domain: string;
  url: string;
  searchUrlTemplate?: string;
  fallbackSearchUrlTemplate?: string;
  description: string;
  priority: number;
  isCustom?: boolean;
}

export interface SuggestedRefLink {
  label: string;
  sourceName: string;
  url: string;
  type: TrustedSource['type'];
}

interface KnowledgeFilePayload {
  schemaVersion?: number;
  updatedAt?: string;
  items: VerifiedKnowledgeItem[];
}

interface TrustedSourcesPayload {
  schemaVersion?: number;
  updatedAt?: string;
  sources: TrustedSource[];
}

const KB_CACHE_KEY = 'kof98_helper_ai_kb_cache_v1';
const CUSTOM_KB_KEY = 'kof98_helper_custom_kb_v1';
const SOURCES_CACHE_KEY = 'kof98_helper_trusted_sources_cache_v1';
const CUSTOM_SOURCES_KEY = 'kof98_helper_custom_sources_v1';

let bundledKbMem: VerifiedKnowledgeItem[] | null = null;
let bundledSourcesMem: TrustedSource[] | null = null;

export function loadCustomKnowledgeItems(): VerifiedKnowledgeItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KB_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as VerifiedKnowledgeItem[];
    return Array.isArray(arr) ? arr.map((it) => ({ ...it, isCustom: true })) : [];
  } catch {
    return [];
  }
}

export function saveCustomKnowledgeItems(items: VerifiedKnowledgeItem[]): void {
  try {
    const clean = items.map(({ isCustom: _ignored, ...rest }) => rest);
    localStorage.setItem(CUSTOM_KB_KEY, JSON.stringify(clean));
    window.dispatchEvent(new Event('kof98-ai-kb-changed'));
  } catch {
    /* ignore quota */
  }
}

export function loadCustomTrustedSources(): TrustedSource[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SOURCES_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as TrustedSource[];
    return Array.isArray(arr) ? arr.map((s) => ({ ...s, isCustom: true })) : [];
  } catch {
    return [];
  }
}

export function saveCustomTrustedSources(sources: TrustedSource[]): void {
  try {
    const clean = sources.map(({ isCustom: _ignored, ...rest }) => rest);
    localStorage.setItem(CUSTOM_SOURCES_KEY, JSON.stringify(clean));
    window.dispatchEvent(new Event('kof98-ai-kb-changed'));
  } catch {
    /* ignore quota */
  }
}

export async function loadBundledKnowledge(forceRefresh = false): Promise<VerifiedKnowledgeItem[]> {
  if (bundledKbMem && !forceRefresh) return bundledKbMem;
  try {
    const res = await fetch('./data/ai_knowledge.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as KnowledgeFilePayload;
    const items = Array.isArray(data?.items) ? data.items : [];
    bundledKbMem = items;
    try {
      localStorage.setItem(KB_CACHE_KEY, JSON.stringify(items));
    } catch {
      /* ignore quota */
    }
    return items;
  } catch {
    try {
      const raw = localStorage.getItem(KB_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as VerifiedKnowledgeItem[];
        bundledKbMem = Array.isArray(cached) ? cached : [];
        return bundledKbMem;
      }
    } catch {
      /* ignore */
    }
    return bundledKbMem ?? [];
  }
}

export async function loadBundledTrustedSources(forceRefresh = false): Promise<TrustedSource[]> {
  if (bundledSourcesMem && !forceRefresh) return bundledSourcesMem;
  try {
    const res = await fetch('./data/trusted_sources.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as TrustedSourcesPayload;
    const sources = Array.isArray(data?.sources) ? data.sources : [];
    bundledSourcesMem = sources;
    try {
      localStorage.setItem(SOURCES_CACHE_KEY, JSON.stringify(sources));
    } catch {
      /* ignore quota */
    }
    return sources;
  } catch {
    try {
      const raw = localStorage.getItem(SOURCES_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as TrustedSource[];
        bundledSourcesMem = Array.isArray(cached) ? cached : [];
        return bundledSourcesMem;
      }
    } catch {
      /* ignore */
    }
    return bundledSourcesMem ?? [];
  }
}

export async function getAllVerifiedKnowledge(forceRefresh = false): Promise<VerifiedKnowledgeItem[]> {
  const bundled = await loadBundledKnowledge(forceRefresh);
  const custom = loadCustomKnowledgeItems();
  // Custom items override bundled if same id, otherwise append
  const map = new Map<string, VerifiedKnowledgeItem>();
  for (const b of bundled) map.set(b.id, b);
  for (const c of custom) map.set(c.id, { ...c, isCustom: true });
  return [...map.values()];
}

export async function getAllTrustedSources(forceRefresh = false): Promise<TrustedSource[]> {
  const bundled = await loadBundledTrustedSources(forceRefresh);
  const custom = loadCustomTrustedSources();
  const map = new Map<string, TrustedSource>();
  for (const b of bundled) map.set(b.id, b);
  for (const c of custom) map.set(c.id, { ...c, isCustom: true });
  return [...map.values()].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99));
}

export function retrieveVerifiedKnowledge(
  question: string,
  items: VerifiedKnowledgeItem[],
  tokens: string[],
  maxItems = 4
): VerifiedKnowledgeItem[] {
  const normQ = normalizeStr(question);
  if (!normQ || items.length === 0) return [];

  const scored = items
    .map((item) => {
      let score = 0;
      const normTitle = normalizeStr(item.title);
      const normBody = normalizeStr(`${item.content} ${item.note || ''} ${item.source}`);
      const normCat = normalizeStr(item.category);

      // Strong boost for exact keyword phrase matches
      for (const kw of item.keywords || []) {
        const nkw = normalizeStr(kw);
        if (!nkw) continue;
        if (normQ.includes(nkw)) {
          score += nkw.includes(' ') ? 14 : nkw.length >= 4 ? 8 : 5;
        } else {
          for (const t of tokens) {
            if (nkw.includes(t) || t.includes(nkw)) {
              score += t.length >= 4 ? 3 : 1.5;
            }
          }
        }
      }

      if (normQ.length >= 4 && normTitle.includes(normQ)) score += 12;
      if (normCat && normQ.includes(normCat)) score += 4;

      for (const t of tokens) {
        if (normTitle.includes(t)) score += t.length >= 4 ? 4 : 2;
        if (normBody.includes(t)) score += t.length >= 4 ? 2 : 1;
      }

      return { item, score };
    })
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxItems);

  return scored.map((x) => x.item);
}

const OROCHI_TRIGGER_RE =
  /(orochi|dai xa|suc manh orochi|earth|tooth|beast|wind|thunder|flame|dark|death|thach phu|mach dat|troc da|rang nhon|cuong da|ban nang|vet gio|gio thoang|no loi|loi bao|than viem|hon an|am tri|ven toan|phuc thu|toai hon|luoi liem|quyen truong|vien do|da xuc tac|o so [1-6]|o [1-6]|slot [1-6]|vi tri [1-6]|vi tri so [1-6])/i;

export function retrieveOrochiPowerSnippets(
  question: string,
  tokens: string[]
): { text: string; matchedElements: OrochiElement[] } | null {
  const normQ = normalizeStr(question);
  if (!OROCHI_TRIGGER_RE.test(normQ)) return null;

  const build = loadOrochiBuild();
  const scored = OROCHI_ELEMENTS.map((el) => {
    let score = 0;
    const elKey = normalizeStr(`${el.nameVi} ${el.nameEn} ${el.targetLabel}`);
    if (normQ.includes(normalizeStr(el.nameEn))) score += 10;
    if (el.slotIndex !== null) {
      const slotNum = el.slotIndex + 1;
      if (
        new RegExp(`\\b(o|o so|slot|vi tri|vi tri so)\\s*${slotNum}\\b`).test(normQ)
      ) {
        score += 12;
      }
    }
    if (el.nameVi.length >= 2 && new RegExp(`\\b${normalizeStr(el.nameVi)}\\b`).test(normQ)) {
      score += 8;
    }
    for (const t of el.talents) {
      const tNorm = normalizeStr(`${t.codeEn} ${t.nameVi} ${t.shortBuff} ${t.descEn}`);
      if (normQ.includes(normalizeStr(t.codeEn).replace('·', ' ')) || normQ.includes(normalizeStr(t.codeEn))) {
        score += 16;
      }
      if (normQ.includes(normalizeStr(t.nameVi))) score += 14;
      for (const tok of tokens) {
        if (tNorm.includes(tok)) score += tok.length >= 4 ? 2.5 : 1;
      }
    }
    for (const tok of tokens) {
      if (elKey.includes(tok)) score += 2;
    }
    return { el, score };
  })
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const chosen = scored.length > 0 ? scored.map((x) => x.el) : OROCHI_ELEMENTS.slice(0, 6);
  const lines = chosen.map((el) => {
    const active = getActiveTalents(el, build);
    const activeIds = new Set(active.map((a) => a.id));
    const talentLines =
      scored.length > 0
        ? el.talents.map((t) => {
            const mark = activeIds.has(t.id) ? ' [Đang chọn]' : '';
            const side = t.side === 'left' ? 'Trái' : 'Phải';
            const note = t.serverNote ? ` (${t.serverNote})` : '';
            return `  - Tầng ${t.tier} ${side} | ${t.codeEn} (${t.nameVi})${mark}: ${t.descVi}${note} [Ảnh: ${t.imageUrl}]`;
          })
        : [
            `  - Nhánh đang chọn: ${active.map((a) => `${a.codeEn} ${a.nameVi} (${a.shortBuff})`).join('; ')}`,
          ];
    return `• ${el.order}. ${el.nameVi} (${el.nameEn}) — ${el.targetLabel}\n  Vai trò: ${el.roleHint}\n  Mở khóa: ${el.unlockCondition}\n${talentLines.join('\n')}`;
  });

  return {
    text: lines.join('\n\n'),
    matchedElements: chosen,
  };
}

export function buildCommunitySearchLinks(
  question: string,
  sources: TrustedSource[]
): SuggestedRefLink[] {
  const cleaned = question
    .replace(/[?!.,;:/\\()[\]{}"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const compactQuery = cleaned.split(' ').slice(0, 8).join(' ') || "KOF'98 UM OL";
  const encoded = encodeURIComponent(compactQuery);

  return sources.slice(0, 4).map((src) => {
    const tpl = src.searchUrlTemplate || src.url;
    const url = tpl.includes('{q}') ? tpl.replace(/\{q\}/g, encoded) : src.url;
    return {
      label:
        src.type === 'youtube'
          ? `Tìm trên ${src.name}`
          : src.type === 'wiki'
            ? `Tra trên ${src.name}`
            : `Xem ${src.name}`,
      sourceName: src.name,
      url,
      type: src.type,
    };
  });
}
