import {
  LR_GATE_COSTS,
  LR_STAR_COSTS,
  sumGateBeads,
} from '../data/lrUpgradeCosts';
import type {
  Article,
  Fighter,
  GameFeature,
  SavedTeam,
  Striker,
  UserFighterState,
} from '../types';
import { ROLE_META, APTITUDE_LABEL } from '../types';
import { normalizeStr } from '../utils/teamAnalysis';
import { summarizeSkill } from '../utils/skillSummary';

export type AiProviderId =
  | 'gemini'
  | 'openai'
  | 'openrouter'
  | 'groq'
  | 'deepseek'
  | 'custom';

export interface ProviderPreset {
  id: AiProviderId;
  label: string;
  defaultModel: string;
  suggestedModels: string[];
  defaultBaseUrl: string;
  keyHint: string;
  keyPlaceholder: string;
  requiresBaseUrl?: boolean;
}

export const AI_PROVIDERS: ProviderPreset[] = [
  {
    id: 'gemini',
    label: 'Google Gemini',
    defaultModel: 'gemini-3.5-flash-lite',
    suggestedModels: ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.5-pro'],
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    keyHint: 'Lấy key miễn phí tại aistudio.google.com',
    keyPlaceholder: 'AIza...',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1', 'o4-mini'],
    defaultBaseUrl: 'https://api.openai.com/v1',
    keyHint: 'platform.openai.com/api-keys',
    keyPlaceholder: 'sk-...',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    defaultModel: 'deepseek/deepseek-chat-v3-0324:free',
    suggestedModels: [
      'deepseek/deepseek-chat-v3-0324:free',
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemini-2.0-flash-exp:free',
      'qwen/qwen3-235b-a22b:free',
      'mistralai/mistral-small-3.1-24b-instruct:free',
    ],
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    keyHint: 'openrouter.ai/keys (model :free miễn phí)',
    keyPlaceholder: 'sk-or-v1-...',
  },
  {
    id: 'groq',
    label: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    suggestedModels: [
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant',
      'qwen/qwen3-32b',
      'gemma2-9b-it',
    ],
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    keyHint: 'console.groq.com/keys (miễn phí, tốc độ rất nhanh)',
    keyPlaceholder: 'gsk_...',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    defaultModel: 'deepseek-chat',
    suggestedModels: ['deepseek-chat', 'deepseek-reasoner'],
    defaultBaseUrl: 'https://api.deepseek.com',
    keyHint: 'platform.deepseek.com/api_keys',
    keyPlaceholder: 'sk-...',
  },
  {
    id: 'custom',
    label: 'Custom (OpenAI-compatible)',
    defaultModel: '',
    suggestedModels: [],
    defaultBaseUrl: '',
    keyHint: 'Tự nhập Base URL chuẩn OpenAI (vd: https://your-host/v1)',
    keyPlaceholder: 'Nhập API key của endpoint...',
    requiresBaseUrl: true,
  },
];

export interface ProviderUserSettings {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export const FALLBACK_CORE_PROVIDERS: AiProviderId[] = ['gemini', 'groq', 'openrouter'];

export interface AiConfig {
  activeProvider: AiProviderId;
  autoFallbackOn429: boolean;
  fallbackOrder: AiProviderId[];
  providers: Record<AiProviderId, ProviderUserSettings>;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  providerLabel?: string;
  model?: string;
  fallbackNotice?: string;
}

export interface AiReplyResult {
  content: string;
  providerId: AiProviderId;
  providerLabel: string;
  model: string;
  fallbackNotice?: string;
}

class AiHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AiHttpError';
    this.status = status;
  }
}

const STORAGE_KEY = 'kof98_helper_ai_config_v1';

export function getDefaultAiConfig(): AiConfig {
  const providers = {} as Record<AiProviderId, ProviderUserSettings>;
  for (const p of AI_PROVIDERS) {
    providers[p.id] = {
      apiKey: '',
      model: p.defaultModel,
      baseUrl: p.defaultBaseUrl,
    };
  }
  return {
    activeProvider: 'gemini',
    autoFallbackOn429: true,
    fallbackOrder: ['gemini', 'groq', 'openrouter'],
    providers,
  };
}

export function loadAiConfig(): AiConfig {
  const fallback = getDefaultAiConfig();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    const merged = getDefaultAiConfig();
    if (parsed.activeProvider && merged.providers[parsed.activeProvider]) {
      merged.activeProvider = parsed.activeProvider;
    }
    if (typeof parsed.autoFallbackOn429 === 'boolean') {
      merged.autoFallbackOn429 = parsed.autoFallbackOn429;
    }
    if (Array.isArray(parsed.fallbackOrder) && parsed.fallbackOrder.length > 0) {
      const valid = parsed.fallbackOrder.filter((id): id is AiProviderId =>
        Boolean(merged.providers[id])
      );
      for (const core of FALLBACK_CORE_PROVIDERS) {
        if (!valid.includes(core)) valid.push(core);
      }
      merged.fallbackOrder = [...new Set(valid)];
    }
    if (parsed.providers) {
      for (const p of AI_PROVIDERS) {
        const saved = parsed.providers[p.id];
        if (saved) {
          merged.providers[p.id] = {
            apiKey: typeof saved.apiKey === 'string' ? saved.apiKey : '',
            model:
              typeof saved.model === 'string' && saved.model.trim()
                ? p.id === 'gemini' && saved.model.trim() === 'gemini-2.5-flash'
                  ? 'gemini-3.5-flash-lite'
                  : saved.model
                : p.defaultModel,
            baseUrl:
              typeof saved.baseUrl === 'string'
                ? saved.baseUrl
                : p.defaultBaseUrl,
          };
        }
      }
    }
    return merged;
  } catch {
    return fallback;
  }
}

export function saveAiConfig(config: AiConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  // Notify other components (e.g., floating chat header) immediately
  window.dispatchEvent(new Event('kof98-ai-config-changed'));
}

export function getProviderPreset(id: AiProviderId): ProviderPreset {
  return AI_PROVIDERS.find((p) => p.id === id) || AI_PROVIDERS[0];
}

// --- Client-side lightweight RAG context builder ---

const STOP_WORDS = new Set([
  'la', 'gi', 'co', 'khong', 'cua', 'cho', 'va', 'voi', 'trong', 'toi', 'minh',
  'ban', 'anh', 'em', 'nay', 'kia', 'nao', 'sao', 'bao', 'nhieu', 'the', 'can',
  'nen', 'hay', 'hon', 'duoc', 'bi', 'cac', 'nhung', 'mot', 'hai', 'ba', 'o',
  'tai', 'tu', 'den', 've', 'di', 'ra', 'vao', 'dung', 'lam', 'xem', 'tim',
  'hoi', 'so', 'sanh', 'giua', 'voi', 'doi', 'hinh', 'vo', 'si', 'tuong',
  'kof', 'kof98', 'game', 'um', 'ol', 'ai', 'giup', 'phan', 'tich',
]);

function extractTokens(question: string): string[] {
  const norm = normalizeStr(question);
  return [...new Set(norm.split(' ').filter((w) => w.length >= 2 && !STOP_WORDS.has(w)))];
}

function scoreText(text: string, fullQ: string, tokens: string[]): number {
  const norm = normalizeStr(text);
  if (!norm) return 0;
  let score = 0;
  if (fullQ.length >= 3 && norm.includes(fullQ)) score += 10;
  for (const t of tokens) {
    if (norm.includes(t)) score += t.length >= 4 ? 3 : 1.5;
  }
  return score;
}

export interface RagDataSources {
  fighters: Fighter[];
  strikers: Striker[];
  features: GameFeature[];
  knowledge: Article[];
  season: Article | null;
  userRoster: Record<string, UserFighterState>;
  savedTeams: SavedTeam[];
}

function formatFighterCompact(f: Fighter): string {
  const roleLabel = ROLE_META[f.role].label;
  const rarityLabel = APTITUDE_LABEL[f.rarity];
  const tags = [...f.characterTags, ...f.skillTags].slice(0, 8).join(', ');
  const skillSummaries = f.skills
    .filter((s) => /nội tại 2|nhị môn|độc chiêu|tứ môn|tuyệt k|vũ khí|lục môn/i.test(s.tier))
    .slice(0, 5)
    .map((s) => {
      const sum = summarizeSkill(s);
      const shortEff = sum.bullets.slice(0, 2).join('; ');
      return `  - ${s.tier} | ${s.name}: ${shortEff}`;
    })
    .join('\n');
  const fates = f.fates
    .filter((ft) => ft.type === 'team')
    .map((ft) => `${ft.name} (${ft.partners.join(', ')})`)
    .slice(0, 4)
    .join('; ');

  return [
    `• ${f.nameVi}${f.nameZh ? ` [${f.nameZh}]` : ''} — ${rarityLabel}, ${roleLabel}${f.season ? `, Mùa ${f.season}` : ''}${f.releaseDate ? `, ra mắt ${f.releaseDate}` : ''}`,
    f.soulType ? `  Hồn lực: ${f.soulType}` : '',
    tags ? `  Nhãn: ${tags}` : '',
    f.hiddenFates.length ? `  Duyên ngầm: ${f.hiddenFates.join(', ')}` : '',
    fates ? `  Duyên đồng đội: ${fates}` : '',
    skillSummaries ? `  Kĩ năng tóm tắt:\n${skillSummaries}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildSystemPrompt(question: string, data: RagDataSources): string {
  const fullQ = normalizeStr(question);
  const tokens = extractTokens(question);
  const sections: string[] = [];

  sections.push(
    `Bạn là Trợ lý AI tích hợp trong ứng dụng cá nhân "KOF'98 Helper" (game Quyền Vương 98 / KOF'98 UM OL).
Quy tắc trả lời:
- Trả lời ngắn gọn, rõ ràng, dễ đọc bằng tiếng Việt.
- Ưu tiên gọi phẩm chất theo đúng số tư chất: "Tư chất 15" (LR), "Tư chất 14" (UR), "Tư chất 13" (SR), "Tư chất 12" (R), "Tư chất 11" (N); gọi "Mảnh vạn năng" và "Mảnh <tên võ sĩ>".
- Chỉ dựa vào dữ liệu tham khảo bên dưới để nêu chỉ số, kĩ năng, duyên, mốc mở và nguyên liệu. Nếu dữ liệu chưa có hoặc không chắc chắn, hãy nói thẳng là chưa có trong dữ liệu app — TUYỆT ĐỐI không bịa số liệu.`
  );

  // 1. User's owned roster & saved teams
  const fighterById = new Map(data.fighters.map((f) => [f.id, f]));
  const strikerById = new Map(data.strikers.map((s) => [s.id, s]));

  const ownedList = Object.values(data.userRoster)
    .filter((r) => r.owned || r.status === 'building' || r.status === 'target')
    .slice(0, 25)
    .map((r) => {
      const f = fighterById.get(r.fighterId);
      if (!f) return '';
      const flags = [
        r.status === 'target' ? 'Mục tiêu' : r.status === 'building' ? 'Đang nuôi' : 'Đã có',
        `${r.stars}★`,
        r.gates > 0 ? `Môn ${r.gates}` : '',
        r.weaponMax ? 'VK MAX' : '',
        r.serverDiffNote ? `Ghi chú: ${r.serverDiffNote}` : '',
      ]
        .filter(Boolean)
        .join(', ');
      return `- ${f.nameVi} (${ROLE_META[f.role].label}): ${flags}`;
    })
    .filter(Boolean);

  if (ownedList.length > 0) {
    sections.push(`## Võ sĩ người dùng đang theo dõi / sở hữu\n${ownedList.join('\n')}`);
  }

  if (data.savedTeams.length > 0) {
    const teamText = data.savedTeams.slice(0, 3).map((t) => {
      const main = t.slots
        .map((id, i) => {
          if (!id) return null;
          const f = fighterById.get(id);
          return f ? `${i < 3 ? 'Trước' : 'Sau'}:${f.nameVi}` : null;
        })
        .filter(Boolean)
        .join(', ');
      const stk = t.strikers
        .map((id) => (id ? strikerById.get(id)?.nameVi : null))
        .filter(Boolean)
        .join(', ');
      return `- ${t.name} [${t.mode}]: ${main || 'trống'}${stk ? ` | Viện trợ: ${stk}` : ''}`;
    });
    sections.push(`## Đội hình đã lưu của người dùng\n${teamText.join('\n')}`);
  }

  // 2. Relevant fighters
  const scoredFighters = data.fighters
    .map((f) => {
      const nameScore = scoreText(`${f.nameVi} ${f.nameZh} ${f.id}`, fullQ, tokens) * 3;
      const bodyScore = scoreText(
        `${f.soulType} ${f.season} ${f.characterTags.join(' ')} ${f.skillTags.join(' ')} ${f.skills.map((s) => `${s.name} ${s.effects.join(' ')}`).join(' ')}`,
        fullQ,
        tokens
      );
      return { f, score: nameScore + bodyScore };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  if (scoredFighters.length > 0) {
    sections.push(
      `## Võ sĩ liên quan trong dữ liệu app\n${scoredFighters.map((x) => formatFighterCompact(x.f)).join('\n\n')}`
    );
  }

  // 3. Relevant strikers
  const scoredStrikers = data.strikers
    .map((s) => ({
      s,
      score:
        scoreText(`${s.nameVi} ${s.skillName}`, fullQ, tokens) * 2.5 +
        scoreText(`${s.triggerCondition} ${s.tiers.red}`, fullQ, tokens),
    }))
    .filter((x) => x.score >= 3.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (scoredStrikers.length > 0) {
    sections.push(
      `## Viện trợ liên quan\n${scoredStrikers
        .map(
          ({ s }) =>
            `• ${s.nameVi} (${ROLE_META[s.role].label}) — ${s.skillName}\n  Kích hoạt: ${s.triggerCondition}\n  Bậc Đỏ: ${s.tiers.red.slice(0, 260)}`
        )
        .join('\n')}`
    );
  }

  // 4. Relevant features
  const scoredFeatures = data.features
    .map((ft) => ({
      ft,
      score:
        scoreText(`${ft.nameVi} ${ft.nameZh}`, fullQ, tokens) * 2.5 +
        scoreText(ft.summary, fullQ, tokens),
    }))
    .filter((x) => x.score >= 3.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (scoredFeatures.length > 0) {
    sections.push(
      `## Tính năng game liên quan\n${scoredFeatures
        .map(
          ({ ft }) =>
            `• ${ft.nameVi}${ft.unlockDay ? ` (Server ${ft.unlockDay} ngày)` : ''}${ft.unlockLevel ? ` (Lv ${ft.unlockLevel})` : ''}: ${ft.summary.slice(0, 260)}`
        )
        .join('\n')}`
    );
  }

  // 5. Knowledge / Season S2 snippets if matched
  if (/(mua s2|season s2|buff mua)/i.test(question) && data.season) {
    const sText = data.season.sections
      .slice(0, 3)
      .map((sec) => `${sec.heading}: ${sec.lines.slice(0, 5).join(' ')}`)
      .join('\n');
    sections.push(`## Mùa giải S2\n${sText.slice(0, 700)}`);
  }

  const matchedKnowledge = data.knowledge
    .filter((art) => scoreText(art.title, fullQ, tokens) >= 3)
    .slice(0, 1);
  if (matchedKnowledge.length > 0) {
    const art = matchedKnowledge[0];
    const body = art.sections
      .slice(0, 3)
      .map((sec) => `${sec.heading}: ${sec.lines.slice(0, 4).join(' ')}`)
      .join('\n');
    sections.push(`## Kiến thức: ${art.title}\n${body.slice(0, 650)}`);
  }

  // 6. Tư chất 15 upgrade costs if question mentions stars/gates/shards/materials
  if (/(sao|bat mon|mon|nguyen lieu|manh|van nang|dang|smax|thuoc|nang cap)/i.test(fullQ)) {
    const starLine = LR_STAR_COSTS.map((s) => `${s.from}→${s.to}★: ${s.mvn}`).join(', ');
    const gateLines = LR_GATE_COSTS.map((g) => {
      const t = sumGateBeads(g.beads);
      return `- Môn ${g.gate} (${g.name}): ${t.lrShards} Mảnh võ sĩ, ${t.gems} Đá TT${t.extraShards ? `, ${t.extraShards} Mảnh vạn năng` : ''}${t.weapons ? `, ${t.weapons} VK` : ''}, ${t.goldWan} vạn vàng`;
    }).join('\n');
    sections.push(
      `## Nguyên liệu Tư chất 15 chuẩn\n- Tăng sao (tổng 960 mảnh): ${starLine}\n- Bát Môn (15 → 15+):\n${gateLines}`
    );
  }

  return sections.join('\n\n');
}

// --- Provider API calls ---

function normalizeOpenAiEndpoint(baseUrl: string): string {
  const clean = (baseUrl || '').trim().replace(/\/+$/, '');
  if (!clean) throw new Error('Chưa nhập Base URL cho Custom provider.');
  if (clean.endsWith('/chat/completions')) return clean;
  return `${clean}/chat/completions`;
}

async function callGemini(
  settings: ProviderUserSettings,
  systemPrompt: string,
  history: ChatMessage[]
): Promise<string> {
  const model = (settings.model || 'gemini-3.5-flash-lite').trim();
  const base = (
    settings.baseUrl || 'https://generativelanguage.googleapis.com/v1beta'
  ).replace(/\/+$/, '');
  const url = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;

  const contents = history.slice(-10).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 1500,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new AiHttpError(`Gemini HTTP ${res.status}: ${errText.slice(0, 220)}`, res.status);
  }

  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const reply = json.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || '')
    .join('')
    .trim();
  if (!reply) throw new Error('Gemini không trả về nội dung phản hồi.');
  return reply;
}

async function callOpenAICompatible(
  providerId: AiProviderId,
  settings: ProviderUserSettings,
  systemPrompt: string,
  history: ChatMessage[]
): Promise<string> {
  const preset = getProviderPreset(providerId);
  const endpoint = normalizeOpenAiEndpoint(settings.baseUrl || preset.defaultBaseUrl);
  const model = (settings.model || preset.defaultModel).trim();
  if (!model) throw new Error('Vui lòng nhập tên Model trong phần Cấu hình Trợ lý AI.');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${settings.apiKey.trim()}`,
  };
  if (providerId === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = "KOF'98 Helper";
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
  ];

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.4,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new AiHttpError(
      `${preset.label} HTTP ${res.status}: ${errText.slice(0, 220)}`,
      res.status
    );
  }

  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const reply = json.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error(`${preset.label} không trả về nội dung phản hồi.`);
  return reply;
}

function isRateLimitError(err: unknown): boolean {
  if (err instanceof AiHttpError && err.status === 429) return true;
  if (err instanceof Error && /\b429\b|RESOURCE_EXHAUSTED|rate[\s_-]?limit|quota/i.test(err.message)) {
    return true;
  }
  return false;
}

export async function sendAiChatMessage(
  config: AiConfig,
  history: ChatMessage[],
  data: RagDataSources
): Promise<AiReplyResult> {
  const primaryId = config.activeProvider;
  const primarySettings = config.providers[primaryId];
  if (!primarySettings || !primarySettings.apiKey.trim()) {
    throw new Error('Bạn chưa nhập API Key cho nhà cung cấp đang chọn.');
  }

  const lastUserMsg = [...history].reverse().find((m) => m.role === 'user')?.content || '';
  const systemPrompt = buildSystemPrompt(lastUserMsg, data);

  // Build attempt queue: activeProvider first, then configured fallbackOrder entries with saved keys
  const queue: AiProviderId[] = [primaryId];
  if (config.autoFallbackOn429) {
    const order = config.fallbackOrder?.length ? config.fallbackOrder : FALLBACK_CORE_PROVIDERS;
    for (const candidate of order) {
      if (candidate === primaryId) continue;
      if (config.providers[candidate]?.apiKey?.trim()) {
        queue.push(candidate);
      }
    }
  }

  const rateLimitedNames: string[] = [];
  let lastErr: unknown = null;

  for (let i = 0; i < queue.length; i++) {
    const providerId = queue[i];
    const preset = getProviderPreset(providerId);
    const settings = config.providers[providerId];
    const model = (settings.model || preset.defaultModel).trim();

    try {
      const content =
        providerId === 'gemini'
          ? await callGemini(settings, systemPrompt, history)
          : await callOpenAICompatible(providerId, settings, systemPrompt, history);

      const fallbackNotice =
        rateLimitedNames.length > 0
          ? `Đã chuyển sang ${preset.label} do ${rateLimitedNames.join(', ')} chạm giới hạn 429`
          : undefined;

      return {
        content,
        providerId,
        providerLabel: preset.label,
        model,
        fallbackNotice,
      };
    } catch (err) {
      lastErr = err;
      const canFallback = config.autoFallbackOn429 && isRateLimitError(err) && i < queue.length - 1;
      if (canFallback) {
        rateLimitedNames.push(preset.label);
        continue;
      }
      throw err;
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('Không thể kết nối tới nhà cung cấp AI nào.');
}
