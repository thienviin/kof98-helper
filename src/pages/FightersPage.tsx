import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Heart,
  GitCompare,
  Star,
  Check,
  X,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { FighterAvatar } from '../components/FighterAvatar';
import { normalizeStr } from '../utils/teamAnalysis';
import { RARITY_META, ROLE_META, type FighterRole, type Rarity } from '../types';

export function FightersPage() {
  const { fighters, userRoster, upsertFighterState, compareIds, toggleCompare } = useAppStore();

  const [query, setQuery] = useState('');
  const [rarity, setRarity] = useState<'ALL' | Rarity>('ALL');
  const [role, setRole] = useState<'ALL' | FighterRole>('ALL');
  const [season, setSeason] = useState<string>('ALL');
  const [year, setYear] = useState<string>('ALL');
  const [tag, setTag] = useState<string>('ALL');
  const [soul, setSoul] = useState<string>('ALL');
  const [ownFilter, setOwnFilter] = useState<'ALL' | 'owned' | 'building' | 'target' | 'favorite' | 'unowned'>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name' | 'rarity'>('newest');
  const [showFilters, setShowFilters] = useState(false);

  // Derive available facet options from dataset
  const facets = useMemo(() => {
    const seasons = new Set<string>();
    const years = new Set<string>();
    const tags = new Set<string>();
    const souls = new Set<string>();
    for (const f of fighters) {
      if (f.season) seasons.add(f.season);
      if (f.releaseDate && f.releaseDate.length >= 4) years.add(f.releaseDate.slice(0, 4));
      f.skillTags.forEach((t) => tags.add(t));
      f.characterTags.forEach((t) => tags.add(t));
      if (f.soulType) {
        const baseSoul = f.soulType.split(/\s+/)[0];
        if (baseSoul) souls.add(f.soulType);
      }
    }
    return {
      seasons: Array.from(seasons).sort().reverse(),
      years: Array.from(years).sort().reverse(),
      tags: Array.from(tags).sort((a, b) => a.localeCompare(b, 'vi')),
      souls: Array.from(souls).sort((a, b) => a.localeCompare(b, 'vi')),
    };
  }, [fighters]);

  const activeFilterCount =
    (rarity !== 'ALL' ? 1 : 0) +
    (role !== 'ALL' ? 1 : 0) +
    (season !== 'ALL' ? 1 : 0) +
    (year !== 'ALL' ? 1 : 0) +
    (tag !== 'ALL' ? 1 : 0) +
    (soul !== 'ALL' ? 1 : 0) +
    (ownFilter !== 'ALL' ? 1 : 0);

  const resetFilters = () => {
    setQuery('');
    setRarity('ALL');
    setRole('ALL');
    setSeason('ALL');
    setYear('ALL');
    setTag('ALL');
    setSoul('ALL');
    setOwnFilter('ALL');
  };

  const filtered = useMemo(() => {
    const q = normalizeStr(query);
    const list = fighters.filter((f) => {
      if (rarity !== 'ALL' && f.rarity !== rarity) return false;
      if (role !== 'ALL' && f.role !== role) return false;
      if (season !== 'ALL' && f.season !== season) return false;
      if (year !== 'ALL' && !f.releaseDate.startsWith(year)) return false;
      if (soul !== 'ALL' && f.soulType !== soul) return false;
      if (tag !== 'ALL' && !f.skillTags.includes(tag) && !f.characterTags.includes(tag)) {
        return false;
      }

      const st = userRoster[f.id];
      if (ownFilter === 'owned' && !st?.owned) return false;
      if (ownFilter === 'building' && st?.status !== 'building') return false;
      if (ownFilter === 'target' && st?.status !== 'target') return false;
      if (ownFilter === 'favorite' && !st?.favorite) return false;
      if (ownFilter === 'unowned' && st?.owned) return false;

      if (q) {
        const hay = normalizeStr(
          [
            f.nameVi,
            f.nameZh,
            f.source,
            f.soulType,
            f.season,
            ...f.skillTags,
            ...f.characterTags,
            ...f.skills.map((s) => `${s.name} ${s.effects.join(' ')}`),
          ].join(' ')
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const rRank = { LR: 0, UR: 1, SR: 2 };
    list.sort((a, b) => {
      if (sortBy === 'name') return a.nameVi.localeCompare(b.nameVi, 'vi');
      if (sortBy === 'oldest') return (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999');
      if (sortBy === 'rarity') {
        if (rRank[a.rarity] !== rRank[b.rarity]) return rRank[a.rarity] - rRank[b.rarity];
        return (b.releaseDate || '').localeCompare(a.releaseDate || '');
      }
      // newest
      if (rRank[a.rarity] !== rRank[b.rarity]) return rRank[a.rarity] - rRank[b.rarity];
      if ((b.releaseDate || '') !== (a.releaseDate || '')) {
        return (b.releaseDate || '').localeCompare(a.releaseDate || '');
      }
      return a.nameVi.localeCompare(b.nameVi, 'vi');
    });
    return list;
  }, [fighters, userRoster, query, rarity, role, season, year, tag, soul, ownFilter, sortBy]);

  const ownedCount = useMemo(
    () => Object.values(userRoster).filter((r) => r.owned).length,
    [userRoster]
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-[#F7D57E]">
            <Sparkles className="h-6 w-6 text-[#E04038]" />
            Danh sách Võ sĩ
          </h1>
          <p className="mt-1 text-xs text-[#98A2B3]">
            Hiển thị <span className="font-bold text-[#F2F4F8]">{filtered.length}</span> /{' '}
            {fighters.length} võ sĩ · Đã sở hữu{' '}
            <span className="font-bold text-[#D4A843]">{ownedCount}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              showFilters || activeFilterCount > 0
                ? 'border-[#D4A843]/60 bg-[#D4A843]/15 text-[#F7D57E]'
                : 'border-[#242B3A] bg-[#141821] text-[#CBD5E1] hover:border-[#3A455C]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Bộ lọc
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#D4A843] px-1.5 py-0.5 text-[10px] font-black text-[#0B0D12]">
                {activeFilterCount}
              </span>
            )}
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-xl border border-[#242B3A] bg-[#141821] px-3 py-2 text-xs font-semibold text-[#CBD5E1] focus:border-[#D4A843] focus:outline-none"
          >
            <option value="newest">Mới nhất (LR→SR)</option>
            <option value="oldest">Cũ nhất</option>
            <option value="name">Tên A → Z</option>
            <option value="rarity">Tư chất</option>
          </select>
        </div>
      </div>

      {/* Search + Quick Chips */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D8798]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên Việt/Trung, nhãn, hồn lực, hiệu ứng kĩ năng (vd: hóa đá, phá giáp, hồi nộ)..."
            className="w-full rounded-xl border border-[#242B3A] bg-[#141821] py-2.5 pl-10 pr-9 text-sm text-[#F2F4F8] placeholder-[#647084] transition focus:border-[#D4A843]/70 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7D8798] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Quick Rarity & Role Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'LR', 'UR', 'SR'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRarity(r)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                rarity === r
                  ? r === 'ALL'
                    ? 'border-[#D4A843] bg-[#D4A843]/20 text-[#F7D57E]'
                    : `border-transparent ${RARITY_META[r].badge}`
                  : 'border-[#242B3A] bg-[#141821] text-[#98A2B3] hover:text-white'
              }`}
            >
              {r === 'ALL' ? 'Tất cả' : r}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-[#242B3A]" />
          {(['da', 've', 'ki'] as const).map((rl) => {
            const meta = ROLE_META[rl];
            const active = role === rl;
            return (
              <button
                key={rl}
                onClick={() => setRole(active ? 'ALL' : rl)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                  active
                    ? `${meta.bg} ${meta.color} ${meta.border}`
                    : 'border-[#242B3A] bg-[#141821] text-[#98A2B3] hover:text-white'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
          {activeFilterCount > 0 && (
            <button
              onClick={resetFilters}
              className="ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#E04038] hover:bg-[#E04038]/10"
            >
              <RotateCcw className="h-3 w-3" />
              Đặt lại
            </button>
          )}
        </div>
      </div>

      {/* Advanced Filter Drawer */}
      {showFilters && (
        <div className="kof-card grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-5">
          <FilterSelect
            label="Trạng thái tài khoản"
            value={ownFilter}
            onChange={(v) => setOwnFilter(v as typeof ownFilter)}
            options={[
              { value: 'ALL', label: 'Tất cả' },
              { value: 'owned', label: 'Đã sở hữu' },
              { value: 'building', label: 'Đang nuôi' },
              { value: 'target', label: 'Mục tiêu chiêu mộ' },
              { value: 'favorite', label: 'Yêu thích' },
              { value: 'unowned', label: 'Chưa sở hữu' },
            ]}
          />
          <FilterSelect
            label="Mùa giải"
            value={season}
            onChange={setSeason}
            options={[
              { value: 'ALL', label: 'Mọi mùa' },
              ...facets.seasons.map((s) => ({ value: s, label: s })),
            ]}
          />
          <FilterSelect
            label="Năm ra mắt"
            value={year}
            onChange={setYear}
            options={[
              { value: 'ALL', label: 'Mọi năm' },
              ...facets.years.map((y) => ({ value: y, label: y })),
            ]}
          />
          <FilterSelect
            label="Nhãn (Nhân vật / Kĩ năng)"
            value={tag}
            onChange={setTag}
            options={[
              { value: 'ALL', label: 'Mọi nhãn' },
              ...facets.tags.map((t) => ({ value: t, label: t })),
            ]}
          />
          <FilterSelect
            label="Hồn lực"
            value={soul}
            onChange={setSoul}
            options={[
              { value: 'ALL', label: 'Mọi hồn lực' },
              ...facets.souls.map((s) => ({ value: s, label: s })),
            ]}
          />
        </div>
      )}

      {/* Fighter Cards Grid */}
      {filtered.length === 0 ? (
        <div className="kof-card flex flex-col items-center justify-center rounded-2xl py-16 text-center">
          <Search className="h-10 w-10 text-[#3B4457]" />
          <p className="mt-3 text-sm font-semibold text-[#CBD5E1]">Không tìm thấy võ sĩ phù hợp</p>
          <button
            onClick={resetFilters}
            className="mt-3 rounded-xl border border-[#D4A843]/50 bg-[#D4A843]/15 px-4 py-2 text-xs font-bold text-[#F7D57E]"
          >
            Xóa bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((f) => {
            const st = userRoster[f.id];
            const inCompare = compareIds.includes(f.id);
            const roleMeta = ROLE_META[f.role];

            return (
              <div key={f.id} className="kof-card kof-card-hover group relative flex flex-col rounded-2xl p-3.5">
                <Link to={`/fighter/${encodeURIComponent(f.id)}`} className="flex gap-3">
                  <FighterAvatar
                    name={f.nameVi}
                    imageUrl={f.imageUrl}
                    rarity={f.rarity}
                    role={f.role}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1">
                      <h2 className="truncate text-sm font-black text-[#F2F4F8] group-hover:text-[#F7D57E]">
                        {f.nameVi}
                      </h2>
                      {f.season && (
                        <span className="shrink-0 rounded border border-[#D4A843]/40 bg-[#D4A843]/15 px-1.5 py-0.5 text-[9px] font-black text-[#F7D57E]">
                          {f.season}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#98A2B3]">
                      <span className={`font-semibold ${roleMeta.color}`}>{roleMeta.label}</span>
                      {f.releaseDate && <span>· {f.releaseDate}</span>}
                    </div>
                    {f.source && (
                      <div className="mt-1 truncate text-[11px] text-[#7D8798]">{f.source}</div>
                    )}
                    {f.soulType && (
                      <div className="mt-1.5 truncate text-[10px] font-medium text-[#B8C1D1]">
                        Hồn lực: <span className="text-[#F7D57E]">{f.soulType}</span>
                      </div>
                    )}
                  </div>
                </Link>

                {/* Tags preview */}
                {(f.skillTags.length > 0 || f.characterTags.length > 0) && (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {f.skillTags.slice(0, 3).map((t) => (
                      <button
                        key={t}
                        onClick={() => setTag(tag === t ? 'ALL' : t)}
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] transition ${
                          tag === t
                            ? 'border-[#D4A843] bg-[#D4A843]/20 text-[#F7D57E]'
                            : 'border-[#242B3A] bg-[#0F131B] text-[#98A2B3] hover:border-[#3A455C]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                    {f.skillTags.length > 3 && (
                      <span className="px-1 py-0.5 text-[10px] text-[#647084]">
                        +{f.skillTags.length - 3}
                      </span>
                    )}
                  </div>
                )}

                {/* Bottom Action Strip */}
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#202634] pt-2.5 mt-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => upsertFighterState(f.id, { owned: !st?.owned })}
                      className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                        st?.owned
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-[#242B3A] bg-[#0F131B] text-[#7D8798] hover:text-white'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {st?.owned ? `${st.stars}★` : 'Sở hữu'}
                    </button>
                    {st?.owned && st.weaponMax && (
                      <span className="rounded border border-[#D4A843]/40 bg-[#D4A843]/15 px-1.5 py-0.5 text-[9px] font-black text-[#F7D57E]">
                        MAX
                      </span>
                    )}
                    {st?.owned && st.gates > 0 && (
                      <span className="rounded border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-1.5 py-0.5 text-[9px] font-bold text-[#7DD3FC]">
                        Môn {st.gates}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => upsertFighterState(f.id, { favorite: !st?.favorite })}
                      title="Yêu thích"
                      className={`rounded-lg border p-1.5 transition ${
                        st?.favorite
                          ? 'border-[#E04038]/50 bg-[#E04038]/15 text-[#FF6B63]'
                          : 'border-[#242B3A] bg-[#0F131B] text-[#7D8798] hover:text-white'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${st?.favorite ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      onClick={() => toggleCompare(f.id)}
                      title="So sánh"
                      className={`rounded-lg border p-1.5 transition ${
                        inCompare
                          ? 'border-[#D4A843] bg-[#D4A843]/20 text-[#F7D57E]'
                          : 'border-[#242B3A] bg-[#0F131B] text-[#7D8798] hover:text-white'
                      }`}
                    >
                      <GitCompare className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold text-[#98A2B3]">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-xl border border-[#242B3A] bg-[#0E1118] px-3 py-2 text-xs font-medium text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export { Star };
