import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompare, Plus, Trash2, X, Search } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { FighterAvatar } from '../components/FighterAvatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { RARITY_META, ROLE_META, APTITUDE_SHORT, type Fighter } from '../types';
import { normalizeStr } from '../utils/teamAnalysis';

const SKILL_MATCHERS = [
  { label: 'Nội tại 2 / Nhị Môn MAX', re: /nhị môn|nội tại 2/i },
  { label: 'Độc chiêu / Tứ Môn MAX', re: /tứ môn|độc chiêu/i },
  { label: 'Tuyệt kĩ', re: /^tuyệt k/i },
  { label: 'Vũ khí MAX', re: /thức tỉnh vũ khí|vũ khí/i },
  { label: 'Lục Môn SMAX', re: /lục môn|smax/i },
];

export function ComparePage() {
  const { fighters, compareIds, toggleCompare, clearCompare } = useAppStore();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [search, setSearch] = useState('');

  const selected = useMemo(
    () =>
      compareIds
        .map((id) => fighters.find((f) => f.id === id))
        .filter((f): f is Fighter => Boolean(f)),
    [compareIds, fighters]
  );

  const candidates = useMemo(() => {
    const q = normalizeStr(search);
    return fighters
      .filter((f) => !compareIds.includes(f.id))
      .filter((f) => !q || normalizeStr(`${f.nameVi} ${f.nameZh} ${f.rarity}`).includes(q))
      .slice(0, 40);
  }, [fighters, compareIds, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-[#F7D57E]">
            <GitCompare className="h-6 w-6 text-[#E04038]" />
            So sánh Võ sĩ
          </h1>
          <p className="mt-1 text-xs text-[#98A2B3]">
            Chọn tối đa 4 võ sĩ để đặt cạnh nhau ({selected.length}/4).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selected.length < 4 && (
            <button
              onClick={() => setPickerOpen(true)}
              className="kof-btn-primary flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
            >
              <Plus className="h-4 w-4" />
              Thêm võ sĩ
            </button>
          )}
          {selected.length > 0 && (
            <button
              onClick={() => setConfirmClear(true)}
              className="flex items-center gap-1.5 rounded-xl border border-[#242B3A] bg-[#141821] px-3 py-2 text-xs font-semibold text-[#98A2B3] hover:text-[#E04038]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa hết
            </button>
          )}
        </div>
      </div>

      {selected.length === 0 ? (
        <div className="kof-card flex flex-col items-center justify-center rounded-2xl py-16 text-center">
          <GitCompare className="h-12 w-12 text-[#343E52]" />
          <p className="mt-3 text-sm font-bold text-[#CBD5E1]">Chưa chọn võ sĩ nào để so sánh</p>
          <p className="mt-1 max-w-sm text-xs text-[#7D8798]">
            Bấm nút Thêm võ sĩ bên trên hoặc bấm biểu tượng so sánh trực tiếp ở danh sách võ sĩ.
          </p>
          <button
            onClick={() => setPickerOpen(true)}
            className="kof-btn-primary mt-4 rounded-xl px-4 py-2 text-xs"
          >
            Chọn võ sĩ đầu tiên
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto pb-3">
          <table className="w-full min-w-[680px] border-separate border-spacing-2">
            <thead>
              <tr>
                <th className="w-36 rounded-xl border border-[#242B3A] bg-[#0E1118] p-3 text-left text-xs font-black uppercase text-[#98A2B3]">
                  Tiêu chí
                </th>
                {selected.map((f) => (
                  <th
                    key={f.id}
                    className="kof-card relative rounded-2xl p-3 text-left align-top"
                  >
                    <button
                      onClick={() => toggleCompare(f.id)}
                      className="absolute right-2 top-2 rounded-lg p-1 text-[#7D8798] hover:bg-[#E04038]/15 hover:text-[#FF8882]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <Link
                      to={`/fighter/${encodeURIComponent(f.id)}`}
                      className="flex flex-col items-center text-center"
                    >
                      <FighterAvatar
                        name={f.nameVi}
                        imageUrl={f.imageUrl}
                        rarity={f.rarity}
                        role={f.role}
                        size="lg"
                      />
                      <span className="mt-2 text-sm font-black text-[#F7D57E] hover:underline">
                        {f.nameVi}
                      </span>
                      <div className="mt-1 flex items-center gap-1">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] ${RARITY_META[f.rarity].badge}`}>
                          {APTITUDE_SHORT[f.rarity]}
                        </span>
                        <span className={`text-[11px] font-bold ${ROLE_META[f.role].color}`}>
                          {ROLE_META[f.role].label}
                        </span>
                      </div>
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-xs">
              <CompareRow
                label="Ra mắt & Nguồn"
                items={selected.map((f) => `${f.releaseDate || '—'}\n${f.source || ''}`)}
              />
              <CompareRow
                label="Mùa giải"
                items={selected.map((f) => f.season || '—')}
              />
              <CompareRow
                label="Hồn lực"
                items={selected.map((f) =>
                  f.soulType ? `${f.soulType}\n${f.soulDesc || ''}` : '—'
                )}
              />
              <CompareRow
                label="Nhãn kĩ năng"
                items={selected.map((f) =>
                  f.skillTags.length ? f.skillTags.join(' · ') : '—'
                )}
              />
              <CompareRow
                label="Nhãn nhân vật"
                items={selected.map((f) =>
                  f.characterTags.length ? f.characterTags.join(' · ') : '—'
                )}
              />
              <CompareRow
                label="Duyên ngầm"
                items={selected.map((f) =>
                  f.hiddenFates.length ? f.hiddenFates.join(', ') : '—'
                )}
              />
              {SKILL_MATCHERS.map((m) => (
                <CompareRow
                  key={m.label}
                  label={m.label}
                  items={selected.map((f) => {
                    const matched = f.skills.filter((s) => m.re.test(s.tier));
                    const picked = matched[matched.length - 1];
                    if (!picked) return '—';
                    return `${picked.tier} | ${picked.name}\n• ${picked.effects.join('\n• ')}`;
                  })}
                  tall
                />
              ))}
              <CompareRow
                label="Hồn lực sau (5⭐️)"
                items={selected.map((f) => {
                  const s5 = f.backSoul.find((b) => b.star === 5) || f.backSoul[f.backSoul.length - 1];
                  return s5 ? `${s5.star}⭐️: ${s5.text}` : '—';
                })}
                tall
              />
            </tbody>
          </table>
        </div>
      )}

      {/* Fighter Picker Modal */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="kof-card flex max-h-[82vh] w-full max-w-lg flex-col rounded-2xl p-4">
            <div className="flex items-center justify-between border-b border-[#202634] pb-3">
              <h3 className="text-sm font-black text-[#F7D57E]">Chọn võ sĩ so sánh</h3>
              <button onClick={() => setPickerOpen(false)} className="text-[#98A2B3] hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative my-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D8798]" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên võ sĩ..."
                className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] py-2 pl-9 pr-3 text-sm text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
              />
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {candidates.map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    toggleCompare(f.id);
                    if (compareIds.length + 1 >= 4) setPickerOpen(false);
                  }}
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
                    <div className="truncate text-sm font-bold text-[#F2F4F8]">{f.nameVi}</div>
                    <div className="text-[11px] text-[#98A2B3]">
                      {APTITUDE_SHORT[f.rarity]} · {ROLE_META[f.role].label} {f.releaseDate ? `· ${f.releaseDate}` : ''}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmClear}
        title="Xóa bảng so sánh?"
        description={`Xóa toàn bộ ${selected.length} võ sĩ đang chọn khỏi bảng so sánh.`}
        confirmLabel="Xóa hết"
        tone="danger"
        onConfirm={() => {
          clearCompare();
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}

function CompareRow({
  label,
  items,
  tall = false,
}: {
  label: string;
  items: string[];
  tall?: boolean;
}) {
  return (
    <tr>
      <td className="rounded-xl border border-[#242B3A] bg-[#0E1118] p-3 align-top font-bold text-[#D4A843]">
        {label}
      </td>
      {items.map((text, idx) => (
        <td
          key={idx}
          className={`kof-card rounded-xl p-3 align-top whitespace-pre-line leading-relaxed text-[#CBD5E1] ${
            tall ? 'max-h-64 text-[11px]' : ''
          }`}
        >
          {text}
        </td>
      ))}
    </tr>
  );
}
