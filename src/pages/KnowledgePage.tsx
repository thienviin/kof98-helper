import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Search,
  Shield,
  Layers,
  Sparkles,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { FighterAvatar } from '../components/FighterAvatar';
import { normalizeStr } from '../utils/teamAnalysis';
import {
  ROLE_META,
  type FeatureCategory,
  type FighterRole,
  type StrikerTiers,
} from '../types';

type HubTab = 'strikers' | 'features' | 'knowledge' | 'season';

const TIER_META: { key: keyof StrikerTiers; label: string; cls: string }[] = [
  { key: 'white', label: 'Trắng', cls: 'border-slate-400/50 bg-slate-200/15 text-slate-200' },
  { key: 'green', label: 'Lục', cls: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300' },
  { key: 'blue', label: 'Lam', cls: 'border-sky-500/50 bg-sky-500/15 text-sky-300' },
  { key: 'purple', label: 'Tím', cls: 'border-purple-500/50 bg-purple-500/15 text-purple-300' },
  { key: 'orange', label: 'Cam', cls: 'border-orange-500/50 bg-orange-500/15 text-orange-300' },
  { key: 'red', label: 'Đỏ', cls: 'border-red-500/60 bg-red-500/20 text-red-300' },
];

const FEATURE_CAT_LABEL: Record<FeatureCategory, string> = {
  power: 'Lực chiến',
  mode: 'Chế độ chơi',
  other: 'Tính năng khác',
};

export function KnowledgePage() {
  const { strikers, strikerRules, features, knowledge, season, featureNotes } =
    useAppStore();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as HubTab) || 'strikers';
  const [tab, setTabState] = useState<HubTab>(
    ['strikers', 'features', 'knowledge', 'season'].includes(initialTab)
      ? initialTab
      : 'strikers'
  );
  const setTab = (next: HubTab) => {
    setTabState(next);
    setSearchParams(next === 'strikers' ? {} : { tab: next }, { replace: true });
  };

  // Strikers state
  const [stQuery, setStQuery] = useState('');
  const [stRole, setStRole] = useState<'ALL' | FighterRole>('ALL');
  const [stTier, setStTier] = useState<keyof StrikerTiers>('red');
  const [showRules, setShowRules] = useState(false);
  const [expandedStriker, setExpandedStriker] = useState<string | null>(null);

  // Features state
  const [ftQuery, setFtQuery] = useState('');
  const [ftCat, setFtCat] = useState<'ALL' | FeatureCategory>('ALL');
  const [maxDay, setMaxDay] = useState<number>(365);
  const [maxLv, setMaxLv] = useState<number>(200);

  // Knowledge article selection
  const [selectedArticleId, setSelectedArticleId] = useState<string>(knowledge[0]?.id || 'stats');

  const filteredStrikers = useMemo(() => {
    const q = normalizeStr(stQuery);
    return strikers.filter((s) => {
      if (stRole !== 'ALL' && s.role !== stRole) return false;
      if (q) {
        const hay = normalizeStr(
          `${s.nameVi} ${s.skillName} ${s.triggerCondition} ${Object.values(s.tiers).join(' ')}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [strikers, stQuery, stRole]);

  const filteredFeatures = useMemo(() => {
    const q = normalizeStr(ftQuery);
    return features.filter((ft) => {
      if (ftCat !== 'ALL' && ft.category !== ftCat) return false;
      if (ft.unlockDay !== null && ft.unlockDay > maxDay) return false;
      if (ft.unlockLevel !== null && ft.unlockLevel > maxLv) return false;
      if (q) {
        const hay = normalizeStr(
          `${ft.nameVi} ${ft.nameZh} ${ft.summary} ${ft.sections.map((s) => `${s.heading} ${s.lines.join(' ')}`).join(' ')}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [features, ftQuery, ftCat, maxDay, maxLv]);

  const activeArticle =
    knowledge.find((a) => a.id === selectedArticleId) || knowledge[0] || null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-[#F7D57E]">
          <BookOpen className="h-6 w-6 text-[#E04038]" />
          Kiến thức &amp; Tính năng
        </h1>
        <p className="mt-1 text-xs text-[#98A2B3]">
          Tổng hợp Viện trợ, Tính năng game, Kiến thức nền tảng &amp; Mùa S2 (đã lược bỏ thông báo NPH &amp; Mẹo vặt).
        </p>
      </div>

      {/* Main Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'strikers', label: `Viện trợ (${strikers.length})`, icon: Shield },
            { id: 'features', label: `Tính năng (${features.length})`, icon: Layers },
            { id: 'knowledge', label: `Kiến thức (${knowledge.length})`, icon: BookOpen },
            { id: 'season', label: 'Mùa giải S2', icon: Sparkles },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              tab === id
                ? 'border-[#D4A843]/60 bg-[#D4A843]/20 text-[#F7D57E]'
                : 'border-[#242B3A] bg-[#141821] text-[#98A2B3] hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* STRIKERS TAB */}
      {tab === 'strikers' && (
        <div className="space-y-3">
          {strikerRules && (
            <div className="kof-card rounded-2xl p-4">
              <button
                onClick={() => setShowRules((v) => !v)}
                className="flex w-full items-center justify-between text-left text-xs font-black uppercase tracking-wide text-[#F7D57E]"
              >
                <span>Quy tắc thi triển Viện trợ</span>
                {showRules ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {showRules && (
                <div className="mt-3 space-y-2 border-t border-[#202634] pt-3 text-xs leading-relaxed text-[#CBD5E1]">
                  {strikerRules.sections.map((sec, i) => (
                    <div key={i} className="space-y-1">
                      {sec.heading && <div className="font-bold text-[#F7D57E]">{sec.heading}</div>}
                      {sec.lines.map((l, li) => (
                        <p key={li}>{l}</p>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D8798]" />
              <input
                type="text"
                value={stQuery}
                onChange={(e) => setStQuery(e.target.value)}
                placeholder="Tìm tên viện trợ, kĩ năng, hiệu ứng (vd: hóa đá, hồi nộ, hồi sinh)..."
                className="w-full rounded-xl border border-[#242B3A] bg-[#141821] py-2 pl-9 pr-3 text-sm text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'da', 've', 'ki'] as const).map((rl) => (
                <button
                  key={rl}
                  onClick={() => setStRole(rl)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                    stRole === rl
                      ? 'border-[#D4A843]/60 bg-[#D4A843]/20 text-[#F7D57E]'
                      : 'border-[#242B3A] bg-[#141821] text-[#98A2B3]'
                  }`}
                >
                  {rl === 'ALL' ? 'Tất cả' : ROLE_META[rl].label}
                </button>
              ))}
            </div>
          </div>

          {/* Tier preview selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold text-[#98A2B3]">Xem nhanh bậc:</span>
            {TIER_META.map((t) => (
              <button
                key={t.key}
                onClick={() => setStTier(t.key)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                  stTier === t.key ? t.cls : 'border-[#242B3A] bg-[#141821] text-[#7D8798]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredStrikers.map((st) => {
              const isOpen = expandedStriker === st.id;
              const tierInfo = TIER_META.find((t) => t.key === stTier)!;
              return (
                <div key={st.id} className="kof-card rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-start gap-3">
                    <FighterAvatar name={st.nameVi} imageUrl={st.imageUrl} role={st.role} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-sm font-black text-[#F2F4F8]">{st.nameVi}</h3>
                        <span className={`text-[10px] font-bold ${ROLE_META[st.role].color}`}>
                          {ROLE_META[st.role].label}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[#D4A843]">{st.skillName}</div>
                      <div className="mt-1 text-[11px] text-[#98A2B3]">{st.triggerCondition}</div>
                    </div>
                  </div>

                  <div className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${tierInfo.cls}`}>
                    <span className="font-black">Bậc {tierInfo.label}: </span>
                    <span className="text-[#E2E8F0]">{st.tiers[stTier] || '—'}</span>
                  </div>

                  <button
                    onClick={() => setExpandedStriker(isOpen ? null : st.id)}
                    className="flex items-center gap-1 text-[11px] font-bold text-[#98A2B3] hover:text-[#F7D57E]"
                  >
                    {isOpen ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" /> Thu gọn 6 bậc
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" /> Xem đủ 6 bậc (Trắng → Đỏ)
                      </>
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-1.5 border-t border-[#202634] pt-2.5">
                      {TIER_META.map((tm) => (
                        <div key={tm.key} className="rounded-lg border border-[#202634] bg-[#0E1118] p-2 text-[11px]">
                          <span className="font-bold text-[#F7D57E]">{tm.label}: </span>
                          <span className="text-[#CBD5E1]">{st.tiers[tm.key] || '—'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FEATURES TAB */}
      {tab === 'features' && (
        <div className="space-y-3">
          <div className="kof-card grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D8798]" />
              <input
                type="text"
                value={ftQuery}
                onChange={(e) => setFtQuery(e.target.value)}
                placeholder="Tìm tính năng..."
                className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] py-2 pl-9 pr-3 text-xs text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
              />
            </div>

            <select
              value={ftCat}
              onChange={(e) => setFtCat(e.target.value as typeof ftCat)}
              className="rounded-xl border border-[#242B3A] bg-[#0E1118] px-3 py-2 text-xs font-semibold text-[#F2F4F8]"
            >
              <option value="ALL">Mọi nhóm tính năng</option>
              <option value="power">Tính năng lực chiến</option>
              <option value="mode">Chế độ chơi</option>
              <option value="other">Tính năng khác</option>
            </select>

            <label className="space-y-1">
              <span className="flex justify-between text-[10px] font-semibold text-[#98A2B3]">
                <span>Ngày mở server tối đa</span>
                <span className="text-[#F7D57E]">{maxDay >= 365 ? 'Tất cả' : `≤ ${maxDay} ngày`}</span>
              </span>
              <input
                type="range"
                min={30}
                max={365}
                step={15}
                value={maxDay}
                onChange={(e) => setMaxDay(Number(e.target.value))}
                className="w-full accent-[#D4A843]"
              />
            </label>

            <label className="space-y-1">
              <span className="flex justify-between text-[10px] font-semibold text-[#98A2B3]">
                <span>Cấp độ mở tối đa</span>
                <span className="text-[#55C7F2]">{maxLv >= 200 ? 'Tất cả' : `≤ Lv${maxLv}`}</span>
              </span>
              <input
                type="range"
                min={50}
                max={200}
                step={5}
                value={maxLv}
                onChange={(e) => setMaxLv(Number(e.target.value))}
                className="w-full accent-[#2EA8D9]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredFeatures.map((ft) => {
              const existingNote = featureNotes[ft.id] || '';
              return (
                <Link
                  key={ft.id}
                  to={`/feature/${encodeURIComponent(ft.id)}`}
                  className="kof-card kof-card-hover group flex flex-col rounded-2xl p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded bg-[#1C2230] px-1.5 py-0.5 text-[10px] font-bold text-[#D4A843]">
                        {FEATURE_CAT_LABEL[ft.category]}
                      </span>
                      <h3 className="mt-1 text-sm font-black text-[#F2F4F8] transition group-hover:text-[#F7D57E]">
                        {ft.nameVi}
                      </h3>
                      {ft.nameZh && <div className="text-[11px] text-[#7D8798]">{ft.nameZh}</div>}
                    </div>
                    <div className="flex flex-col items-end gap-1 text-[10px]">
                      {ft.unlockDay !== null && (
                        <span className="flex items-center gap-1 rounded border border-[#D4A843]/30 bg-[#D4A843]/10 px-1.5 py-0.5 font-semibold text-[#F7D57E]">
                          <CalendarClock className="h-3 w-3" /> {ft.unlockDay} ngày
                        </span>
                      )}
                      {ft.unlockLevel !== null && (
                        <span className="rounded border border-[#2EA8D9]/30 bg-[#2EA8D9]/10 px-1.5 py-0.5 font-semibold text-[#7DD3FC]">
                          Lv {ft.unlockLevel}
                        </span>
                      )}
                    </div>
                  </div>

                  {ft.summary && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#98A2B3]">{ft.summary}</p>
                  )}

                  {existingNote && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                      <span className="font-bold">Ghi chú: </span>
                      {existingNote}
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between pt-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-bold text-[#D4A843] transition group-hover:translate-x-0.5">
                      Đọc chi tiết <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-[10px] text-[#647084]">
                      {ft.sections.length > 0 ? `${ft.sections.length} mục` : 'Xem trang'}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* KNOWLEDGE TAB */}
      {tab === 'knowledge' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex gap-2 overflow-x-auto pb-1 lg:col-span-3 lg:flex-col lg:overflow-visible">
            {knowledge.map((art) => (
              <button
                key={art.id}
                onClick={() => setSelectedArticleId(art.id)}
                className={`shrink-0 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                  activeArticle?.id === art.id
                    ? 'border-[#D4A843]/60 bg-[#D4A843]/20 text-[#F7D57E]'
                    : 'border-[#242B3A] bg-[#141821] text-[#CBD5E1] hover:border-[#3A455C]'
                }`}
              >
                {art.title}
              </button>
            ))}
          </div>

          <div className="kof-card rounded-2xl p-5 lg:col-span-9">
            {activeArticle ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-[#202634] pb-3">
                  <h2 className="text-lg font-black text-[#F7D57E]">{activeArticle.title}</h2>
                  <a
                    href={activeArticle.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[#7D8798] hover:text-[#D4A843]"
                  >
                    Nguồn <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="space-y-4 text-[13px] leading-relaxed text-[#CBD5E1]">
                  {activeArticle.sections.map((sec, i) => (
                    <div key={i} className="space-y-1.5">
                      {sec.heading && (
                        <h3 className="text-sm font-black text-[#F7D57E]">{sec.heading}</h3>
                      )}
                      {sec.lines.map((l, li) => (
                        <p key={li}>{l}</p>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#98A2B3]">Chưa có dữ liệu kiến thức.</p>
            )}
          </div>
        </div>
      )}

      {/* SEASON S2 TAB */}
      {tab === 'season' && (
        <div className="kof-card rounded-2xl p-5">
          {season ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-[#202634] pb-3">
                <div>
                  <span className="rounded border border-[#D4A843]/40 bg-[#D4A843]/15 px-2 py-0.5 text-[10px] font-black text-[#F7D57E]">
                    MÙA GIẢI HIỆN TẠI
                  </span>
                  <h2 className="mt-1.5 text-xl font-black text-[#F7D57E]">{season.title}</h2>
                </div>
                <a
                  href={season.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[#7D8798] hover:text-[#D4A843]"
                >
                  Nguồn <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="space-y-4 text-[13px] leading-relaxed text-[#CBD5E1]">
                {season.sections.map((sec, i) => (
                  <div key={i} className="space-y-1.5">
                    {sec.heading && (
                      <h3 className="text-sm font-black text-[#F7D57E]">{sec.heading}</h3>
                    )}
                    {sec.lines.map((l, li) => (
                      <p key={li}>{l}</p>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#98A2B3]">Chưa có dữ liệu Mùa giải S2.</p>
          )}
        </div>
      )}
    </div>
  );
}
