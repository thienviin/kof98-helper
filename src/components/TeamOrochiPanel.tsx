import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Eye, Flame, Layers, Shield, Sparkles, X } from 'lucide-react';
import { FighterAvatar } from './FighterAvatar';
import {
  OROCHI_BY_SLOT,
  OROCHI_ELEMENTS,
  OROCHI_FEATURE_ROUTE,
  getActiveTalents,
  loadOrochiBuild,
  saveOrochiBuild,
  type OrochiBranchChoice,
  type OrochiBuild,
  type OrochiElement,
  type OrochiTalent,
} from '../data/orochiPower';
import { ROLE_META, type Fighter } from '../types';

interface TeamOrochiPanelProps {
  slots: (string | null)[];
  fighterById: Map<string, Fighter>;
  selectedSlot: number | 'team';
  onSelectSlot: (slot: number | 'team') => void;
}

export function TeamOrochiPanel({
  slots,
  fighterById,
  selectedSlot,
  onSelectSlot,
}: TeamOrochiPanelProps) {
  const [build, setBuild] = useState<OrochiBuild>(() => loadOrochiBuild());
  const [previewTalent, setPreviewTalent] = useState<{
    element: OrochiElement;
    talent: OrochiTalent;
  } | null>(null);

  useEffect(() => {
    const onRemote = () => setBuild(loadOrochiBuild());
    window.addEventListener('kof98:orochi-build-updated', onRemote);
    return () => window.removeEventListener('kof98:orochi-build-updated', onRemote);
  }, []);

  useEffect(() => {
    if (!previewTalent) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewTalent(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewTalent]);

  const setTierChoice = (
    elementId: OrochiElement['id'],
    tier: 1 | 2 | 3,
    choice: OrochiBranchChoice,
  ) => {
    const key = tier === 1 ? 't1' : tier === 2 ? 't2' : 't3';
    const next: OrochiBuild = {
      ...build,
      [elementId]: { ...build[elementId], [key]: choice },
    };
    setBuild(next);
    saveOrochiBuild(next);
  };

  const darkEl = OROCHI_ELEMENTS[6];
  const deathEl = OROCHI_ELEMENTS[7];
  const darkActive = getActiveTalents(darkEl, build);
  const deathActive = getActiveTalents(deathEl, build);

  const activeElement: OrochiElement =
    selectedSlot === 'team' ? darkEl : OROCHI_BY_SLOT[selectedSlot];

  const activeFighter =
    selectedSlot !== 'team' && slots[selectedSlot]
      ? fighterById.get(slots[selectedSlot]!)
      : undefined;

  const slot1Fighter = slots[0] ? fighterById.get(slots[0]!) : undefined;
  const slot6Fighter = slots[5] ? fighterById.get(slots[5]!) : undefined;

  const featureLink = `${OROCHI_FEATURE_ROUTE}?element=${activeElement.id}`;

  return (
    <div className="kof-card rounded-2xl p-4 space-y-4">
      {/* Header + Jump Button to Orochi Power Feature Tab */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.07] pb-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-[#FFE39A]">
            <Sparkles className="h-4 w-4 text-[#E04038]" />
            Sức mạnh Orochi — Buff theo vị trí
          </h3>
          <p className="mt-0.5 text-[11px] text-[#98A2B3]">
            Chọn từng ô 1–6 để xem chính xác buff võ sĩ nhận được và chỉnh nhánh thiên phú đang dùng.
          </p>
        </div>

        <Link
          to={featureLink}
          className="kof-btn-primary inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px]"
        >
          <Layers className="h-3.5 w-3.5" />
          Mở tính năng Orochi Power
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* 6 Slot Pills + Team (Dark/Death) Pill */}
      <div
        role="tablist"
        aria-label="Chọn vị trí Sức mạnh Orochi"
        className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7"
      >
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const el = OROCHI_BY_SLOT[idx];
          const fighter = slots[idx] ? fighterById.get(slots[idx]!) : undefined;
          const isSelected = selectedSlot === idx;
          return (
            <button
              key={idx}
              role="tab"
              aria-selected={isSelected}
              type="button"
              onClick={() => onSelectSlot(idx)}
              className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-all duration-150 active:scale-[0.98] ${
                isSelected
                  ? `${el.accentBorder} ${el.accentBg} ${el.accentGlow}`
                  : 'border-white/[0.07] bg-[#0E1118] hover:border-white/[0.16]'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className={`tabular-nums text-[10px] font-black ${isSelected ? el.accentText : 'text-[#98A2B3]'}`}>
                  Ô {idx + 1} · {el.nameVi}
                </span>
                <span className="text-[9px] text-[#7D8798]">{idx < 3 ? 'Trước' : 'Sau'}</span>
              </div>
              <span className="mt-0.5 line-clamp-1 w-full text-[11px] font-bold text-[#F4F0E8]">
                {fighter ? fighter.nameVi : 'Trống'}
              </span>
            </button>
          );
        })}

        <button
          role="tab"
          aria-selected={selectedSlot === 'team'}
          type="button"
          onClick={() => onSelectSlot('team')}
          className={`col-span-2 flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-all duration-150 active:scale-[0.98] sm:col-span-2 lg:col-span-1 ${
            selectedSlot === 'team'
              ? 'border-fuchsia-400/45 bg-fuchsia-500/15 shadow-[0_0_24px_-10px_rgba(217,70,239,0.5)]'
              : 'border-white/[0.07] bg-[#0E1118] hover:border-white/[0.16]'
          }`}
        >
          <span
            className={`text-[10px] font-black ${
              selectedSlot === 'team' ? 'text-fuchsia-300' : 'text-[#98A2B3]'
            }`}
          >
            Ám &amp; Tử
          </span>
          <span className="mt-0.5 line-clamp-1 text-[11px] font-bold text-[#F4F0E8]">Toàn đội</span>
        </button>
      </div>

      {/* Content Area */}
      {selectedSlot !== 'team' ? (
        <div className="space-y-3">
          {/* Fighter + Bound Element Summary */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${activeElement.accentBorder} bg-[#0D1018]`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {activeFighter ? (
                <FighterAvatar
                  name={activeFighter.nameVi}
                  imageUrl={activeFighter.imageUrl}
                  rarity={activeFighter.rarity}
                  role={activeFighter.role}
                  size="sm"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#141821] text-xs font-black text-[#7D8798]">
                  Ô {selectedSlot + 1}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-sm font-black text-[#F4F0E8]">
                    {activeFighter ? activeFighter.nameVi : `Chưa chọn võ sĩ ở Ô ${selectedSlot + 1}`}
                  </span>
                  {activeFighter && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${ROLE_META[activeFighter.role].bg} ${ROLE_META[activeFighter.role].color}`}
                    >
                      {ROLE_META[activeFighter.role].label}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-[#98A2B3]">
                  Nhận nguyên tố{' '}
                  <strong className={activeElement.accentText}>
                    {activeElement.order}. {activeElement.nameVi} ({activeElement.nameEn})
                  </strong>{' '}
                  · {activeElement.roleHint}
                </div>
              </div>
            </div>
            <div className="text-[10px] text-[#7D8798]">{activeElement.orbBonus}</div>
          </div>

          {/* 3 Tiers of the Slot's Element */}
          <div className="space-y-2">
            {([1, 2, 3] as const).map((tier) => {
              const cfg = build[activeElement.id];
              const choice = tier === 1 ? cfg.t1 : tier === 2 ? cfg.t2 : cfg.t3;
              const left = activeElement.talents.find((t) => t.tier === tier && t.side === 'left')!;
              const right = activeElement.talents.find((t) => t.tier === tier && t.side === 'right')!;
              const shown = choice === 'both' ? [left, right] : choice === 'left' ? [left] : [right];

              return (
                <div
                  key={tier}
                  className="rounded-xl border border-white/[0.07] bg-[#0D1018]/90 p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wide text-[#D4A843]">
                      Tầng {tier} {tier === 3 ? '· Biến đổi' : ''}
                    </span>
                    <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#080A10] p-0.5 text-[10px] font-bold">
                      {(
                        [
                          ['left', 'Trái'],
                          ['right', 'Phải'],
                          ['both', 'Cả 2'],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setTierChoice(activeElement.id, tier, val)}
                          className={`rounded-md px-2 py-0.5 transition ${
                            choice === val
                              ? 'bg-[#D4A843] text-[#110D05]'
                              : 'text-[#8C96A8] hover:text-[#F4F0E8]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {shown.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-start justify-between gap-2.5 rounded-lg border border-white/[0.05] bg-[#131722]/85 p-2.5"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`text-[11px] font-black ${activeElement.accentText}`}>
                              {t.nameVi}
                            </span>
                            <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-bold text-[#98A2B3]">
                              {t.codeEn}
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed text-[#D0D7E2]">{t.descVi}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewTalent({ element: activeElement, talent: t })}
                          title="Xem ảnh gốc trong game"
                          className="kof-btn-surface inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-[#FFE39A]"
                        >
                          <Eye className="h-3 w-3" />
                          Ảnh
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cross-slot & Row Synergy Hints */}
          <div className="rounded-xl border border-white/[0.07] bg-[#0B0E16] p-3 space-y-1.5 text-[11px]">
            <div className="flex items-center gap-1.5 font-black uppercase tracking-wide text-[#C888FF]">
              <Shield className="h-3.5 w-3.5" />
              Hiệu ứng liên kết &amp; Toàn đội áp dụng cho Ô {selectedSlot + 1}
            </div>
            {selectedSlot === 0 && (
              <p className="text-[#CBD5E1]">
                • <strong className="text-amber-300">Liên kết Địa → Ô 6:</strong> Thiên phú Mạch đất của Ô 1 đang chia sẻ sát thương bảo vệ{' '}
                <strong className="text-[#FFE39A]">
                  {slot6Fighter ? slot6Fighter.nameVi : 'võ sĩ Ô số 6'}
                </strong>
                .
              </p>
            )}
            {selectedSlot === 5 && (
              <p className="text-[#CBD5E1]">
                • <strong className="text-amber-300">Được bảo vệ từ Ô 1 (Địa):</strong>{' '}
                <strong className="text-[#FFE39A]">
                  {slot1Fighter ? slot1Fighter.nameVi : 'Võ sĩ Ô số 1'}
                </strong>{' '}
                chia sẻ sát thương cho Ô 6 cả trận qua thiên phú Mạch đất.
              </p>
            )}
            <p className="text-[#CBD5E1]">
              • <strong className="text-fuchsia-300">Ám ({selectedSlot < 3 ? 'Hàng trước' : 'Hàng sau'}):</strong>{' '}
              {selectedSlot < 3
                ? 'Vẹn toàn · Công tăng +15% ST (hoặc +30%/+45% khi có Biến đổi) nếu ST < Kháng ST.'
                : 'Vẹn toàn · Thủ tăng +15% Kháng ST (hoặc +30%/+45% khi có Biến đổi) nếu Kháng ST < ST.'}{' '}
              Kèm hồi máu Ám trị toàn đội.
            </p>
            <p className="text-[#98A2B3]">
              • <strong className="text-red-400">Tử (Toàn đội):</strong>{' '}
              {deathActive.map((t) => t.nameVi).join(' · ')}.
            </p>
          </div>
        </div>
      ) : (
        /* Team-wide Dark & Death Elements */
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[
            { el: darkEl, active: darkActive },
            { el: deathEl, active: deathActive },
          ].map(({ el, active }) => (
            <div key={el.id} className={`rounded-xl border p-3 space-y-2 ${el.accentBorder} bg-[#0D1018]`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Flame className={`h-4 w-4 ${el.accentText}`} />
                  <span className={`text-xs font-black ${el.accentText}`}>
                    {el.order}. {el.nameVi} ({el.nameEn})
                  </span>
                </div>
                <Link
                  to={`${OROCHI_FEATURE_ROUTE}?element=${el.id}`}
                  className="text-[10px] font-bold text-[#D4A843] hover:underline"
                >
                  Chỉnh nhánh →
                </Link>
              </div>
              <p className="text-[11px] text-[#98A2B3]">{el.roleHint}</p>
              <div className="space-y-1.5">
                {active.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#131722] p-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#F4F0E8]">
                        {t.nameVi}{' '}
                        <span className="text-[9px] font-semibold text-[#7D8798]">({t.codeEn})</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#CBD5E1]">{t.shortBuff}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewTalent({ element: el, talent: t })}
                      className="kof-btn-surface shrink-0 rounded-lg p-1.5 text-[#FFE39A]"
                      title="Xem ảnh trong game"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick In-Game Screenshot Preview Modal */}
      {previewTalent && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewTalent(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#D4A843]/40 bg-[#0B0D14] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#131722] px-4 py-3">
              <div>
                <div className={`text-[11px] font-black ${previewTalent.element.accentText}`}>
                  {previewTalent.element.nameVi} · {previewTalent.talent.codeEn}
                </div>
                <div className="text-sm font-black text-[#FFE39A]">{previewTalent.talent.nameVi}</div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTalent(null)}
                className="kof-btn-surface rounded-lg p-1.5 text-[#CBD5E1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-4">
              <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#06070B] p-2">
                <img
                  src={previewTalent.talent.imageUrl}
                  alt={previewTalent.talent.nameVi}
                  className="mx-auto max-h-[50vh] w-full object-contain"
                />
              </div>
              <p className="text-xs leading-relaxed text-[#D7DEE9]">{previewTalent.talent.descVi}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
