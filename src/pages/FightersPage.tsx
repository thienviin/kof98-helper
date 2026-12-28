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
import { ROLE_META, APTITUDE_SHORT, type FighterRole, type Rarity } from '../types';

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
        souls.add(f.soulType);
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

    const rRank: Record<Rarity, number> = { LR: 0, UR: 1, SR: 2, R: 3, N: 4 };
    const getPowerTuple = (f: (typeof fighters)[number], st?: (typeof userRoster)[string]) => {
      const owned = Boolean(st?.owned);
      const stars = owned ? st?.stars || 0 : 0;
      const gates = owned ? st?.gates || 0 : 0;
      const rank = owned ? st?.rankIndex || 0 : 0;
      const weapon = owned && st?.weaponMax ? 1 : 0;
      const backSoul = owned ? st?.backSoulLevel || 0 : 0;
      const rarityPower =
        f.rarity === 'LR' ? 5 : f.rarity === 'UR' ? 4 : f.rarity === 'SR' ? 3 : f.rarity === 'R' ? 2 : 1;
      // Composite score weighted: Bát môn & Sao & Đẳng > Vũ khí MAX & Hồn lực sau > Tư chất
      const score =
        stars * 10000 +
        gates * 1200 +
        rank * 400 +
        weapon * 350 +
        backSoul * 150 +
        rarityPower * 10;
      return score;
    };

    list.sort((a, b) => {
      const stA = userRoster[a.id];
      const stB = userRoster[b.id];
      const favA = Boolean(stA?.favorite);
      const favB = Boolean(stB?.favorite);

      // 1. Pinned favorites ALWAYS appear first
      if (favA !== favB) return favA ? -1 : 1;

      // 2. Among favorites: stronger first -> ticked earlier first
      if (favA && favB) {
        const diffPower = getPowerTuple(b, stB) - getPowerTuple(a, stA);
        if (diffPower !== 0) return diffPower;
        const timeA = stA?.favoritedAt || stA?.updatedAt || '9999';
        const timeB = stB?.favoritedAt || stB?.updatedAt || '9999';
        if (timeA !== timeB) return timeA.localeCompare(timeB);
      }

      if (sortBy === 'name') return a.nameVi.localeCompare(b.nameVi, 'vi');
      if (sortBy === 'oldest') return (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999');
      if (sortBy === 'rarity') {
        if (rRank[a.rarity] !== rRank[b.rarity]) return rRank[a.rarity] - rRank[b.rarity];
        return (b.releaseDate || '').localeCompare(a.releaseDate || '');
      }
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
          <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-[#FFE39A] sm:text-[28px]">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E04038]/40 bg-gradient-to-br from-[#E04038]/25 to-[#D4A843]/15 shadow-[inset_0_1px_0_rgba(255,200,180,0.2)]">
              <Sparkles className="h-5 w-5 text-[#FF7B74]" />
            </span>
            Danh sách Võ sĩ
          </h1>
          <p className="tabular-nums mt-1.5 text-xs text-[#98A2B3]">
            Hiển thị <span className="font-bold text-[#F4F0E8]">{filtered.length}</span> /{' '}
            {fighters.length} võ sĩ · Đã sở hữu{' '}
            <span className="font-bold text-[#F7D57E]">{ownedCount}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
              showFilters || activeFilterCount > 0
                ? 'kof-chip kof-chip-active-gold'
                : 'kof-btn-surface text-[#CBD5E1]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Bộ lọc
            {activeFilterCount > 0 && (
              <span className="tabular-nums rounded-full bg-gradient-to-r from-[#F7D57E] to-[#D4A843] px-1.5 py-0.5 text-[10px] font-black text-[#0B0D12]">
                {activeFilterCount}
              </span>
            )}
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="kof-btn-surface rounded-xl px-3.5 py-2 text-xs font-bold text-[#E2E8F0] focus:border-[#D4A843]/60 focus:outline-none"
          >
            <option value="newest" className="bg-[#11141C]">Mới nhất (TC 15→11)</option>
            <option value="oldest" className="bg-[#11141C]">Cũ nhất</option>
            <option value="name" className="bg-[#11141C]">Tên A → Z</option>
            <option value="rarity" className="bg-[#11141C]">Tư chất</option>
          </select>
        </div>
      </div>

      {/* Search + Tactile Filter Chips */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D8798]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên Việt/Trung, nhãn, hồn lực, hiệu ứng kĩ năng (vd: hóa đá, phá giáp, hồi nộ)..."
            className="kof-input w-full rounded-xl py-2.5 pl-10 pr-9 text-sm text-[#F4F0E8] placeholder-[#647084]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#7D8798] transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Rarity & Role Chip Row */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'LR', 'UR', 'SR', 'R', 'N'] as const).map((r) => {
            const active = rarity === r;
            const activeCls =
              r === 'ALL'
                ? 'kof-chip-active-gold'
                : r === 'LR'
                  ? 'kof-chip-active-lr'
                  : r === 'UR'
                    ? 'kof-chip-active-ur'
                    : r === 'SR'
                      ? 'kof-chip-active-sr'
                      : r === 'R'
                        ? 'kof-chip-active-r'
                        : 'kof-chip-active-n';
            return (
              <button
                key={r}
                onClick={() => setRarity(r)}
                className={`kof-chip rounded-full px-3 py-1 text-xs font-bold ${
                  active ? activeCls : 'text-[#98A2B3]'
                }`}
              >
                {r === 'ALL' ? 'Tất cả' : APTITUDE_SHORT[r]}
              </button>
            );
          })}
          <span className="mx-1 h-4 w-px bg-white/10" />
          {(['da', 've', 'ki'] as const).map((rl) => {
            const meta = ROLE_META[rl];
            const active = role === rl;
            const activeCls =
              rl === 'da'
                ? 'kof-chip-active-da'
                : rl === 've'
                  ? 'kof-chip-active-ve'
                  : 'kof-chip-active-ki';
            return (
              <button
                key={rl}
                onClick={() => setRole(active ? 'ALL' : rl)}
                className={`kof-chip rounded-full px-3 py-1 text-xs font-bold ${
                  active ? activeCls : 'text-[#98A2B3]'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
          {activeFilterCount > 0 && (
            <button
              onClick={resetFilters}
              className="kof-chip ml-auto flex items-center gap-1 rounded-full border-[#E04038]/35 bg-[#E04038]/10 px-2.5 py-1 text-[11px] font-bold text-[#FF8B85] hover:border-[#E04038]/60 hover:bg-[#E04038]/20"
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
            className="kof-btn-primary mt-3 rounded-xl px-4 py-2 text-xs"
          >
            Xóa bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((f) => {
            const st = userRoster[f.id];
            const inCompare = compareIds.includes(f.id);
            const roleMeta = ROLE_META[f.role];
            const tierCardCls =
              f.rarity === 'LR'
                ? 'kof-fighter-lr'
                : f.rarity === 'UR'
                  ? 'kof-fighter-ur'
                  : f.rarity === 'SR'
                    ? 'kof-fighter-sr'
                    : f.rarity === 'R'
                      ? 'kof-fighter-r'
                      : 'kof-fighter-n';

            return (
              <div
                key={f.id}
                className={`kof-card kof-card-hover ${tierCardCls} group relative flex flex-col rounded-2xl p-3.5 ${
                  st?.favorite ? 'ring-1 ring-[#E04038]/45' : ''
                }`}
              >
                <Link to={`/fighter/${encodeURIComponent(f.id)}`} className="flex gap-3">
                  <FighterAvatar
                    name={f.nameVi}
                    imageUrl={f.imageUrl}
                    rarity={f.rarity}
                    role={f.role}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1.5">
                      <h2 className="truncate text-sm font-black tracking-tight text-[#F4F0E8] transition group-hover:text-[#FFE39A]">
                        {f.nameVi}
                      </h2>
                      {f.season && (
                        <span className="shrink-0 rounded-md border border-[#D4A843]/45 bg-[#D4A843]/15 px-1.5 py-0.5 text-[9px] font-black tracking-wide text-[#FFE39A] shadow-[inset_0_1px_0_rgba(255,235,180,0.2)]">
                          {f.season}
                        </span>
                      )}
                    </div>
                    <div className="tabular-nums mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#98A2B3]">
                      <span className={`font-bold ${roleMeta.color}`}>{roleMeta.label}</span>
                      {f.releaseDate && <span>· {f.releaseDate}</span>}
                    </div>
                    {f.source && (
                      <div className="mt-1 truncate text-[11px] text-[#7D8798]">{f.source}</div>
                    )}
                    {f.soulType && (
                      <div className="mt-1.5 truncate text-[10px] font-medium text-[#B8C1D1]">
                        Hồn lực: <span className="font-semibold text-[#F7D57E]">{f.soulType}</span>
                      </div>
                    )}
                  </div>
                </Link>

                {/* Skill Tags */}
                {(f.skillTags.length > 0 || f.characterTags.length > 0) && (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {f.skillTags.slice(0, 3).map((t) => (
                      <button
                        key={t}
                        onClick={() => setTag(tag === t ? 'ALL' : t)}
                        className={`kof-chip rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                          tag === t ? 'kof-chip-active-gold' : 'text-[#98A2B3]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                    {f.skillTags.length > 3 && (
                      <span className="tabular-nums px-1 py-0.5 text-[10px] font-medium text-[#647084]">
                        +{f.skillTags.length - 3}
                      </span>
                    )}
                  </div>
                )}

                {/* Card Action Dock */}
                <div className="kof-card-dock mt-auto flex items-center justify-between gap-2 rounded-xl p-1.5 mt-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => upsertFighterState(f.id, { owned: !st?.owned })}
                      className={`kof-chip tabular-nums flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                        st?.owned
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200 shadow-[inset_0_1px_0_rgba(167,243,208,0.28),0_0_14px_-6px_rgba(16,185,129,0.75)]'
                          : 'text-[#98A2B3]'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {st?.owned ? `${st.stars}★` : 'Sở hữu'}
                    </button>
                    {st?.owned && st.weaponMax && (
                      <span className="rounded-md border border-[#D4A843]/45 bg-[#D4A843]/15 px-1.5 py-0.5 text-[9px] font-black text-[#FFE39A]">
                        MAX
                      </span>
                    )}
                    {st?.owned && st.gates > 0 && (
                      <span className="tabular-nums rounded-md border border-[#38BDF8]/35 bg-[#38BDF8]/12 px-1.5 py-0.5 text-[9px] font-bold text-[#7DD3FC]">
                        Môn {st.gates}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => upsertFighterState(f.id, { favorite: !st?.favorite })}
                      title="Yêu thích"
                      className={`kof-chip rounded-lg p-1.5 ${
                        st?.favorite
                          ? 'border-[#E04038]/55 bg-[#E04038]/20 text-[#FF7B74] shadow-[0_0_12px_-4px_rgba(224,64,56,0.75)]'
                          : 'text-[#7D8798]'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${st?.favorite ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      onClick={() => toggleCompare(f.id)}
                      title="So sánh"
                      className={`kof-chip rounded-lg p-1.5 ${
                        inCompare ? 'kof-chip-active-gold' : 'text-[#7D8798]'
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
        className="kof-input rounded-xl px-3 py-2 text-xs font-medium text-[#F4F0E8]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-[#11141C]">
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export { Star };
