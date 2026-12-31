import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Plus,
  Trash2,
  Save,
  Copy,
  X,
  Search,
  CheckCircle2,
  AlertCircle,
  Shield,
  Sparkles,
  Flame,
  Layers,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { FighterAvatar } from '../components/FighterAvatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TeamOrochiPanel } from '../components/TeamOrochiPanel';
import { OROCHI_BY_SLOT, OROCHI_FEATURE_ROUTE } from '../data/orochiPower';
import { analyzeTeam, normalizeStr } from '../utils/teamAnalysis';
import { ROLE_META, APTITUDE_SHORT, type FighterRole, type Rarity, type SavedTeam } from '../types';

function createEmptyTeam(name = 'Đội hình mới'): SavedTeam {
  return {
    id: `team_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    mode: 'PVP',
    slots: [null, null, null, null, null, null],
    strikers: [null, null, null],
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}

export function TeamBuilderPage() {
  const { fighters, strikers, userRoster, savedTeams, saveTeam, deleteTeam } = useAppStore();

  const [draft, setDraft] = useState<SavedTeam>(() =>
    savedTeams[0] ? structuredClone(savedTeams[0]) : createEmptyTeam('Đội hình chính')
  );
  const [orochiSlot, setOrochiSlot] = useState<number | 'team'>(0);
  const [picker, setPicker] = useState<{ kind: 'main' | 'striker'; index: number } | null>(null);
  const [pickSearch, setPickSearch] = useState('');
  const [pickRarity, setPickRarity] = useState<'ALL' | Rarity>('ALL');
  const [pickRole, setPickRole] = useState<'ALL' | FighterRole>('ALL');
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: 'danger' | 'primary';
    action: () => void;
  } | null>(null);

  const fighterById = useMemo(() => new Map(fighters.map((f) => [f.id, f])), [fighters]);
  const strikerById = useMemo(() => new Map(strikers.map((s) => [s.id, s])), [strikers]);
  const ownedSet = useMemo(
    () =>
      new Set(
        Object.values(userRoster)
          .filter((r) => r.owned)
          .map((r) => r.fighterId)
      ),
    [userRoster]
  );

  const analysis = useMemo(
    () => analyzeTeam(draft.slots, draft.strikers, fighters, strikers, ownedSet),
    [draft.slots, draft.strikers, fighters, strikers, ownedSet]
  );

  const openPicker = (kind: 'main' | 'striker', index: number) => {
    setPickSearch('');
    setPickRarity('ALL');
    setPickRole('ALL');
    setOnlyOwned(false);
    setPicker({ kind, index });
  };

  const assignSlot = (id: string | null) => {
    if (!picker) return;
    if (picker.kind === 'main') {
      const next = [...draft.slots];
      // Prevent duplicate fighter in team
      if (id) {
        const dup = next.indexOf(id);
        if (dup !== -1 && dup !== picker.index) next[dup] = next[picker.index];
      }
      next[picker.index] = id;
      setDraft({ ...draft, slots: next });
    } else {
      const next = [...draft.strikers];
      if (id) {
        const dup = next.indexOf(id);
        if (dup !== -1 && dup !== picker.index) next[dup] = next[picker.index];
      }
      next[picker.index] = id;
      setDraft({ ...draft, strikers: next });
    }
    setPicker(null);
  };

  const performSave = async () => {
    const clean = { ...draft, name: draft.name.trim() || 'Đội hình chưa đặt tên' };
    await saveTeam(clean);
    setDraft(clean);
  };

  const handleSave = () => {
    const exists = savedTeams.some((t) => t.id === draft.id);
    if (exists) {
      setConfirmState({
        title: 'Lưu thay đổi đội hình?',
        description: `Cập nhật lại đội hình "${draft.name.trim() || 'Đội hình chưa đặt tên'}" với bố trí hiện tại.`,
        confirmLabel: 'Lưu cập nhật',
        tone: 'primary',
        action: () => {
          setConfirmState(null);
          void performSave();
        },
      });
      return;
    }
    void performSave();
  };

  const handleDuplicate = async () => {
    const copy: SavedTeam = {
      ...structuredClone(draft),
      id: `team_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `${draft.name} (bản sao)`,
      updatedAt: new Date().toISOString(),
    };
    await saveTeam(copy);
    setDraft(copy);
  };

  const handleDelete = (id: string) => {
    const targetTeam = savedTeams.find((t) => t.id === id);
    setConfirmState({
      title: 'Xóa đội hình?',
      description: `Bạn có chắc muốn xóa đội hình "${targetTeam?.name || 'này'}"? Hành động này không thể hoàn tác.`,
      confirmLabel: 'Xóa đội hình',
      tone: 'danger',
      action: () => {
        setConfirmState(null);
        void (async () => {
          await deleteTeam(id);
          if (draft.id === id) {
            const remaining = savedTeams.filter((t) => t.id !== id);
            setDraft(remaining[0] ? structuredClone(remaining[0]) : createEmptyTeam('Đội hình mới'));
          }
        })();
      },
    });
  };

  const pickerFighters = useMemo(() => {
    const q = normalizeStr(pickSearch);
    return fighters.filter((f) => {
      if (pickRarity !== 'ALL' && f.rarity !== pickRarity) return false;
      if (pickRole !== 'ALL' && f.role !== pickRole) return false;
      if (onlyOwned && !ownedSet.has(f.id)) return false;
      if (q && !normalizeStr(`${f.nameVi} ${f.nameZh} ${f.skillTags.join(' ')} ${f.soulType}`).includes(q)) {
        return false;
      }
      return true;
    });
  }, [fighters, pickSearch, pickRarity, pickRole, onlyOwned, ownedSet]);

  const pickerStrikers = useMemo(() => {
    const q = normalizeStr(pickSearch);
    return strikers.filter((s) => {
      if (pickRole !== 'ALL' && s.role !== pickRole) return false;
      if (q && !normalizeStr(`${s.nameVi} ${s.skillName} ${s.triggerCondition}`).includes(q)) {
        return false;
      }
      return true;
    });
  }, [strikers, pickSearch, pickRole]);

  const isSaved = savedTeams.some((t) => t.id === draft.id);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-[#F7D57E]">
            <Users className="h-6 w-6 text-[#E04038]" />
            Xây dựng Đội hình
          </h1>
          <p className="mt-1 text-xs text-[#98A2B3]">
            Tự động phân tích Duyên đồng đội (tính cả võ sĩ đã sở hữu), Duyên ngầm, Hệ, Hồn lực &amp; Viện trợ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={OROCHI_FEATURE_ROUTE}
            className="kof-btn-surface flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#FFE39A]"
            title="Mở trang tính năng Sức mạnh Orochi"
          >
            <Layers className="h-3.5 w-3.5 text-[#D4A843]" />
            Orochi Power
          </Link>
          <button
            onClick={() => setDraft(createEmptyTeam(`Đội hình ${savedTeams.length + 1}`))}
            className="kof-btn-surface flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#E2E8F0]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tạo mới
          </button>
          <button
            onClick={handleDuplicate}
            className="kof-btn-surface flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#E2E8F0]"
          >
            <Copy className="h-3.5 w-3.5" />
            Nhân bản
          </button>
          <button
            onClick={handleSave}
            className="kof-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Save className="h-3.5 w-3.5" />
            Lưu đội hình
          </button>
        </div>
      </div>

      {/* Saved Teams Strip */}
      {savedTeams.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {savedTeams.map((team) => {
            const active = draft.id === team.id;
            const count = team.slots.filter(Boolean).length;
            return (
              <div
                key={team.id}
                className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                  active
                    ? 'border-[#D4A843]/70 bg-[#D4A843]/15 text-[#F7D57E]'
                    : 'border-[#242B3A] bg-[#141821] text-[#CBD5E1] hover:border-[#3A455C]'
                }`}
              >
                <button
                  onClick={() => setDraft(structuredClone(team))}
                  className="flex items-center gap-2 text-left"
                >
                  <span className="rounded bg-[#0E1118] px-1.5 py-0.5 text-[10px] font-bold text-[#98A2B3]">
                    {team.mode}
                  </span>
                  <span className="font-bold">{team.name}</span>
                  <span className="text-[10px] opacity-75">({count}/6)</span>
                </button>
                <button
                  onClick={() => handleDelete(team.id)}
                  title="Xóa đội hình"
                  className="ml-1 text-[#7D8798] hover:text-[#E04038]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Formation Editor */}
        <div className="space-y-4 xl:col-span-7">
          <div className="kof-card rounded-2xl p-4 space-y-4">
            {/* Team meta inputs */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="sm:col-span-2 space-y-1">
                <span className="text-[11px] font-semibold text-[#98A2B3]">Tên đội hình</span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] px-3 py-2 text-sm font-bold text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[#98A2B3]">Chế độ</span>
                <select
                  value={draft.mode}
                  onChange={(e) => setDraft({ ...draft, mode: e.target.value as SavedTeam['mode'] })}
                  className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] px-3 py-2 text-sm font-semibold text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
                >
                  <option value="PVP">PVP</option>
                  <option value="PVE">PVE</option>
                  <option value="Boss">Đua Boss</option>
                  <option value="Khác">Khác</option>
                </select>
              </label>
            </div>

            {/* Front Row */}
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#55C7F2]">
                <span>Hàng trước (Ô 1–3)</span>
                <span className="text-[#7D8798] normal-case font-normal">Ưu tiên Hệ Vệ / Chống chịu</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[0, 1, 2].map((idx) => (
                  <FormationSlot
                    key={idx}
                    slotNumber={idx + 1}
                    label={`Trước ${idx + 1}`}
                    orochiBadge={OROCHI_BY_SLOT[idx]}
                    orochiActive={orochiSlot === idx}
                    onInspectOrochi={() => setOrochiSlot(idx)}
                    fighter={draft.slots[idx] ? fighterById.get(draft.slots[idx]!) : undefined}
                    onClick={() => openPicker('main', idx)}
                    onClear={() => {
                      const next = [...draft.slots];
                      next[idx] = null;
                      setDraft({ ...draft, slots: next });
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Back Row */}
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#FF785A]">
                <span>Hàng sau (Ô 4–6)</span>
                <span className="text-[#7D8798] normal-case font-normal">Ưu tiên Hệ Đả / Kĩ chủ lực</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[3, 4, 5].map((idx) => (
                  <FormationSlot
                    key={idx}
                    slotNumber={idx + 1}
                    label={`Sau ${idx - 2}`}
                    orochiBadge={OROCHI_BY_SLOT[idx]}
                    orochiActive={orochiSlot === idx}
                    onInspectOrochi={() => setOrochiSlot(idx)}
                    fighter={draft.slots[idx] ? fighterById.get(draft.slots[idx]!) : undefined}
                    onClick={() => openPicker('main', idx)}
                    onClear={() => {
                      const next = [...draft.slots];
                      next[idx] = null;
                      setDraft({ ...draft, slots: next });
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Strikers Row */}
            <div className="border-t border-[#202634] pt-4">
              <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#D4A843]">
                <span>Viện trợ (3 slot)</span>
                <span className="text-[#7D8798] normal-case font-normal">Tự xem điều kiện kích hoạt</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[0, 1, 2].map((idx) => {
                  const st = draft.strikers[idx] ? strikerById.get(draft.strikers[idx]!) : undefined;
                  return (
                    <div
                      key={idx}
                      className="relative flex flex-col items-center rounded-xl border border-dashed border-[#2F384B] bg-[#0E1118] p-2.5 text-center transition hover:border-[#D4A843]/60"
                    >
                      {st && (
                        <button
                          onClick={() => {
                            const next = [...draft.strikers];
                            next[idx] = null;
                            setDraft({ ...draft, strikers: next });
                          }}
                          className="absolute right-1.5 top-1.5 rounded-full bg-[#1C2230] p-0.5 text-[#98A2B3] hover:text-[#E04038]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        onClick={() => openPicker('striker', idx)}
                        className="flex w-full flex-col items-center gap-1.5"
                      >
                        {st ? (
                          <>
                            <FighterAvatar name={st.nameVi} imageUrl={st.imageUrl} role={st.role} size="md" />
                            <div className="line-clamp-1 text-xs font-bold text-[#F2F4F8]">{st.nameVi}</div>
                            <div className="line-clamp-1 text-[10px] text-[#98A2B3]">{st.skillName}</div>
                          </>
                        ) : (
                          <>
                            <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#242B3A] bg-[#141821] text-[#647084]">
                              <Plus className="h-5 w-5" />
                            </div>
                            <span className="text-[11px] font-medium text-[#7D8798]">Viện trợ {idx + 1}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Notes */}
            <label className="block space-y-1 border-t border-[#202634] pt-3">
              <span className="text-[11px] font-semibold text-[#98A2B3]">Ghi chú đội hình / chiến thuật</span>
              <textarea
                rows={2}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="VD: Đặt Mukai hàng trước chịu đòn, Ash slot 4 ưu tiên nhận nộ..."
                className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] p-2.5 text-xs text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
              />
            </label>

            {!isSaved && (
              <div className="text-[11px] text-amber-300/90">
                * Đội hình chưa được lưu — nhấn <strong>Lưu đội hình</strong> để giữ lại trong máy.
              </div>
            )}
          </div>

          {/* Orochi Power Integrated Buff Panel */}
          <TeamOrochiPanel
            slots={draft.slots}
            fighterById={fighterById}
            selectedSlot={orochiSlot}
            onSelectSlot={setOrochiSlot}
          />

          {/* Striker trigger conditions */}
          {analysis.strikers.length > 0 && (
            <div className="kof-card rounded-2xl p-4 space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-[#F7D57E]">
                <Sparkles className="h-4 w-4 text-[#D4A843]" />
                Điều kiện kích hoạt Viện trợ
              </h3>
              {analysis.strikers.map((st) => (
                <div key={st.id} className="rounded-xl border border-[#202634] bg-[#0E1118] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#F2F4F8]">
                      {st.nameVi} — <span className="text-[#D4A843]">{st.skillName}</span>
                    </span>
                    <span className={`text-[10px] font-bold ${ROLE_META[st.role].color}`}>
                      {ROLE_META[st.role].label}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#CBD5E1]">{st.triggerCondition || 'Chưa rõ điều kiện.'}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Team Analysis */}
        <div className="space-y-4 xl:col-span-5">
          {/* Balance & Tips */}
          <div className="kof-card rounded-2xl p-4 space-y-3">
            <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-[#F7D57E]">
              <Shield className="h-4 w-4 text-[#2EA8D9]" />
              Phân tích nhanh ({analysis.members.length}/6)
            </h3>

            <div className="grid grid-cols-3 gap-2 text-center">
              {(['da', 've', 'ki'] as const).map((rl) => (
                <div
                  key={rl}
                  className={`rounded-xl border p-2 ${ROLE_META[rl].bg} ${ROLE_META[rl].border}`}
                >
                  <div className={`text-lg font-black ${ROLE_META[rl].color}`}>
                    {analysis.roleCounts[rl]}
                  </div>
                  <div className="text-[10px] font-bold text-[#CBD5E1]">{ROLE_META[rl].label}</div>
                </div>
              ))}
            </div>

            {Object.keys(analysis.soulCounts).length > 0 && (
              <div>
                <div className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-[#98A2B3]">
                  <Flame className="h-3.5 w-3.5 text-[#E04038]" />
                  Phân bố Hồn lực
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(analysis.soulCounts).map(([soul, cnt]) => (
                    <span
                      key={soul}
                      className="rounded-lg border border-[#242B3A] bg-[#0E1118] px-2 py-1 text-[11px] text-[#CBD5E1]"
                    >
                      {soul}: <strong className="text-[#F7D57E]">{cnt}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {analysis.tagCounts.length > 0 && (
              <div>
                <div className="mb-1.5 text-[11px] font-semibold text-[#98A2B3]">
                  Nhãn nổi bật trong đội
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.tagCounts.slice(0, 12).map((tc) => (
                    <span
                      key={`${tc.kind}:${tc.tag}`}
                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${
                        tc.kind === 'season'
                          ? 'border-[#D4A843]/40 bg-[#D4A843]/15 text-[#F7D57E]'
                          : tc.kind === 'character'
                            ? 'border-[#2EA8D9]/40 bg-[#2EA8D9]/15 text-[#7DD3FC]'
                            : 'border-[#242B3A] bg-[#0E1118] text-[#CBD5E1]'
                      }`}
                    >
                      {tc.tag} ×{tc.count}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {analysis.tips.length > 0 && (
              <div className="space-y-1.5 border-t border-[#202634] pt-2.5">
                {analysis.tips.map((tip, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fates check */}
          <div className="kof-card rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wide text-[#F7D57E]">
              Duyên đồng đội ({analysis.activeFates.length} kích /{' '}
              {analysis.activeFates.length + analysis.missingFates.length})
            </h3>
            {analysis.members.length === 0 ? (
              <p className="text-xs text-[#7D8798]">Thêm võ sĩ vào đội hình để tự động kiểm tra Duyên.</p>
            ) : (
              <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                {analysis.activeFates.map((ft, i) => (
                  <div
                    key={`ok-${i}`}
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-[11px]"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {ft.fighterName} — {ft.fateName}
                    </div>
                    <p className="mt-0.5 text-[#CBD5E1]">{ft.description}</p>
                  </div>
                ))}
                {analysis.missingFates.map((ft, i) => (
                  <div
                    key={`miss-${i}`}
                    className="rounded-xl border border-[#242B3A] bg-[#0E1118] p-2.5 text-[11px]"
                  >
                    <div className="font-bold text-[#F2F4F8]">
                      {ft.fighterName} — {ft.fateName}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {ft.partners.map((p) => (
                        <span
                          key={p.name}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            p.active
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-[#E04038]/15 text-[#FF8882]'
                          }`}
                        >
                          {p.active ? '✓' : 'Thiếu'} {p.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Hidden Fates */}
          {analysis.hiddenFates.length > 0 && (
            <div className="kof-card rounded-2xl p-4 space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-wide text-[#D8B4FE]">
                Duyên ngầm (mở Tứ môn / Ngũ môn)
              </h3>
              <div className="space-y-2">
                {analysis.hiddenFates.map((hf) => (
                  <div
                    key={hf.fighterId}
                    className="rounded-xl border border-[#202634] bg-[#0E1118] p-2.5 text-[11px]"
                  >
                    <Link
                      to={`/fighter/${encodeURIComponent(hf.fighterId)}`}
                      className="font-bold text-[#F2F4F8] hover:text-[#F7D57E]"
                    >
                      {hf.fighterName}
                    </Link>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {hf.partners.map((p) => (
                        <span
                          key={p.name}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            p.owned
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-[#1C2230] text-[#98A2B3]'
                          }`}
                        >
                          {p.owned ? '✓' : '○'} {p.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Picker Modal */}
      {picker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="kof-card flex max-h-[85vh] w-full max-w-xl flex-col rounded-2xl p-4">
            <div className="flex items-center justify-between border-b border-[#202634] pb-3">
              <h3 className="text-sm font-black text-[#F7D57E]">
                {picker.kind === 'main'
                  ? `Chọn võ sĩ — ${picker.index < 3 ? `Hàng trước ${picker.index + 1}` : `Hàng sau ${picker.index - 2}`}`
                  : `Chọn Viện trợ ${picker.index + 1}`}
              </h3>
              <button onClick={() => setPicker(null)} className="text-[#98A2B3] hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-3 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D8798]" />
                <input
                  type="text"
                  autoFocus
                  value={pickSearch}
                  onChange={(e) => setPickSearch(e.target.value)}
                  placeholder="Tìm nhanh theo tên, nhãn, hồn lực..."
                  className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] py-2 pl-9 pr-3 text-sm text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {picker.kind === 'main' &&
                  (['ALL', 'LR', 'UR', 'SR', 'R', 'N'] as const).map((r) => (
                    <button
                      key={r}
                      onClick={() => setPickRarity(r)}
                      className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                        pickRarity === r
                          ? 'border-[#D4A843] bg-[#D4A843]/20 text-[#F7D57E]'
                          : 'border-[#242B3A] bg-[#0E1118] text-[#98A2B3]'
                      }`}
                    >
                      {r === 'ALL' ? 'Mọi TC' : APTITUDE_SHORT[r]}
                    </button>
                  ))}
                {(['ALL', 'da', 've', 'ki'] as const).map((rl) => (
                  <button
                    key={rl}
                    onClick={() => setPickRole(rl)}
                    className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                      pickRole === rl
                        ? 'border-[#D4A843] bg-[#D4A843]/20 text-[#F7D57E]'
                        : 'border-[#242B3A] bg-[#0E1118] text-[#98A2B3]'
                    }`}
                  >
                    {rl === 'ALL' ? 'Mọi hệ' : ROLE_META[rl].label}
                  </button>
                ))}
                {picker.kind === 'main' && (
                  <button
                    onClick={() => setOnlyOwned((v) => !v)}
                    className={`ml-auto rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                      onlyOwned
                        ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                        : 'border-[#242B3A] bg-[#0E1118] text-[#98A2B3]'
                    }`}
                  >
                    Chỉ võ sĩ đã có
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {picker.kind === 'main'
                ? pickerFighters.slice(0, 60).map((f) => {
                    const owned = ownedSet.has(f.id);
                    const inTeam = draft.slots.includes(f.id);
                    return (
                      <button
                        key={f.id}
                        onClick={() => assignSlot(f.id)}
                        className="flex w-full items-center gap-3 rounded-xl border border-[#202634] bg-[#0E1118] p-2 text-left transition hover:border-[#D4A843]/60"
                      >
                        <FighterAvatar
                          name={f.nameVi}
                          imageUrl={f.imageUrl}
                          rarity={f.rarity}
                          role={f.role}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-[#F2F4F8]">
                              {f.nameVi}
                            </span>
                            {owned && (
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                Đã có
                              </span>
                            )}
                            {inTeam && (
                              <span className="rounded bg-[#D4A843]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#F7D57E]">
                                Trong đội
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[11px] text-[#98A2B3]">
                            {APTITUDE_SHORT[f.rarity]} · {ROLE_META[f.role].label}
                            {f.soulType ? ` · ${f.soulType}` : ''}
                          </div>
                        </div>
                      </button>
                    );
                  })
                : pickerStrikers.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => assignSlot(st.id)}
                      className="flex w-full items-center gap-3 rounded-xl border border-[#202634] bg-[#0E1118] p-2 text-left transition hover:border-[#D4A843]/60"
                    >
                      <FighterAvatar name={st.nameVi} imageUrl={st.imageUrl} role={st.role} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold text-[#F2F4F8]">
                          {st.nameVi} — <span className="text-[#D4A843]">{st.skillName}</span>
                        </div>
                        <div className="line-clamp-1 text-[11px] text-[#98A2B3]">
                          {st.triggerCondition}
                        </div>
                      </div>
                    </button>
                  ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel}
        tone={confirmState?.tone}
        onConfirm={() => confirmState?.action()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

function FormationSlot({
  slotNumber,
  label,
  orochiBadge,
  orochiActive,
  onInspectOrochi,
  fighter,
  onClick,
  onClear,
}: {
  slotNumber: number;
  label: string;
  orochiBadge: { nameVi: string; accentText: string; accentBg: string; accentBorder: string };
  orochiActive: boolean;
  onInspectOrochi: () => void;
  fighter?: { id: string; nameVi: string; imageUrl: string; rarity: Rarity; role: FighterRole };
  onClick: () => void;
  onClear: () => void;
}) {
  return (
    <div
      className={`relative flex flex-col items-center rounded-xl border bg-[#0E1118] p-2.5 pt-7 text-center transition hover:border-[#D4A843]/60 ${
        orochiActive
          ? `${orochiBadge.accentBorder} border-solid shadow-[0_0_18px_-10px_rgba(212,168,67,0.65)]`
          : 'border-dashed border-[#2F384B]'
      }`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onInspectOrochi();
        }}
        title={`Xem buff Sức mạnh Orochi (${orochiBadge.nameVi}) cho Ô ${slotNumber}`}
        className={`tabular-nums absolute left-1.5 top-1.5 rounded-md border px-1.5 py-0.5 text-[9px] font-black transition hover:brightness-125 ${orochiBadge.accentBorder} ${orochiBadge.accentBg} ${orochiBadge.accentText}`}
      >
        Ô {slotNumber} · {orochiBadge.nameVi}
      </button>
      {fighter && (
        <button
          onClick={onClear}
          className="absolute right-1.5 top-1.5 rounded-full bg-[#1C2230] p-0.5 text-[#98A2B3] hover:text-[#E04038]"
        >
          <X className="h-3 w-3" />
        </button>
      )}
      <button onClick={onClick} className="flex w-full flex-col items-center gap-1.5">
        {fighter ? (
          <>
            <FighterAvatar
              name={fighter.nameVi}
              imageUrl={fighter.imageUrl}
              rarity={fighter.rarity}
              role={fighter.role}
              size="lg"
            />
            <div className="line-clamp-1 text-xs font-bold text-[#F2F4F8]">{fighter.nameVi}</div>
          </>
        ) : (
          <>
            <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-[#242B3A] bg-[#141821] text-[#647084]">
              <Plus className="h-6 w-6" />
            </div>
            <span className="text-[11px] font-medium text-[#7D8798]">{label}</span>
          </>
        )}
      </button>
    </div>
  );
}
