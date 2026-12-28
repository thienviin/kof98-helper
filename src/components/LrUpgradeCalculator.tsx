import { useMemo, useState } from 'react';
import {
  Star,
  ArrowUpCircle,
  DoorOpen,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import {
  LR_STAR_COSTS,
  LR_RANK_TIERS,
  LR_RANK_COSTS,
  LR_GATE_COSTS,
  getRankBadgeCls,
  sumGateBeads,
  formatGoldWan,
} from '../data/lrUpgradeCosts';
import { APTITUDE_LABEL, type Rarity } from '../types';

interface LrUpgradeCalculatorProps {
  fighterName: string;
  rarity: Rarity;
  currentStars: number;
  currentGates: number;
  currentRank?: number;
  onUpdateStars?: (stars: number) => void;
  onUpdateGates?: (gates: number) => void;
  onUpdateRank?: (rankIdx: number) => void;
}

type SubTab = 'all' | 'star' | 'rank' | 'gate';

export function LrUpgradeCalculator({
  fighterName,
  rarity,
  currentStars,
  currentGates,
  currentRank = 0,
  onUpdateStars,
  onUpdateGates,
  onUpdateRank,
}: LrUpgradeCalculatorProps) {
  const [subTab, setSubTab] = useState<SubTab>('all');

  // Star calculator range
  const safeFromStar = Math.min(Math.max(currentStars, 3), 7);
  const [fromStar, setFromStar] = useState<number>(safeFromStar);
  const [toStar, setToStar] = useState<number>(Math.max(safeFromStar, 6));

  // Rank calculator range (0..23)
  const safeFromRank = Math.min(Math.max(currentRank, 0), LR_RANK_TIERS.length - 1);
  const [fromRank, setFromRank] = useState<number>(safeFromRank);
  const [toRank, setToRank] = useState<number>(Math.max(safeFromRank, 19)); // Đỏ
  const [showRankTable, setShowRankTable] = useState<boolean>(false);

  // Gate calculator range (0..8)
  const [fromGate, setFromGate] = useState<number>(Math.min(Math.max(currentGates, 0), 8));
  const [toGate, setToGate] = useState<number>(Math.max(currentGates, 6)); // default Lục Môn SMAX
  const [expandedGate, setExpandedGate] = useState<number | null>(6);

  const starSteps = useMemo(
    () => LR_STAR_COSTS.filter((s) => s.from >= fromStar && s.to <= toStar),
    [fromStar, toStar]
  );
  const totalStarMvn = useMemo(
    () => starSteps.reduce((sum, s) => sum + s.mvn, 0),
    [starSteps]
  );

  const rankSteps = useMemo(
    () => LR_RANK_COSTS.filter((s) => s.fromIdx >= fromRank && s.toIdx <= toRank),
    [fromRank, toRank]
  );
  const rankTotals = useMemo(
    () =>
      rankSteps.reduce(
        (acc, s) => ({
          thuoc: acc.thuoc + s.thuoc,
          chinh: acc.chinh + s.chinh,
          phu: acc.phu + s.phu,
        }),
        { thuoc: 0, chinh: 0, phu: 0 }
      ),
    [rankSteps]
  );

  const selectedGates = useMemo(
    () => LR_GATE_COSTS.filter((g) => g.gate > fromGate && g.gate <= toGate),
    [fromGate, toGate]
  );
  const gateTotals = useMemo(
    () => sumGateBeads(selectedGates.flatMap((g) => g.beads)),
    [selectedGates]
  );

  const combinedFragments = totalStarMvn + gateTotals.lrShards;

  return (
    <div className="space-y-4">
      {rarity !== 'LR' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Võ sĩ này thuộc <strong>{APTITUDE_LABEL[rarity]}</strong>. Bảng nguyên liệu dưới đây tính chuẩn
            cho tướng <strong>tư chất 15</strong> theo yêu cầu của bạn.
          </span>
        </div>
      )}

      {/* Grand Summary Bar */}
      <div className="kof-card rounded-2xl p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-[11px] font-black uppercase tracking-wider text-[#D4A843]">
              Tổng quan nguyên liệu Tư chất 15
            </div>
            <p className="mt-0.5 text-xs text-[#98A2B3]">
              {fromStar}★ → {toStar}★ · {LR_RANK_TIERS[fromRank]} → {LR_RANK_TIERS[toRank]} · Môn{' '}
              {fromGate} → Môn {toGate}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <SummaryPill
              label={`Tổng Mảnh ${fighterName} (Sao + Môn)`}
              value={`${combinedFragments.toLocaleString('vi-VN')}`}
              accent="text-[#F7D57E] border-[#D4A843]/50 bg-[#D4A843]/15"
            />
            {gateTotals.extraShards > 0 && (
              <SummaryPill
                label="Mảnh vạn năng"
                value={`${gateTotals.extraShards}`}
                accent="text-[#FF8882] border-[#E04038]/40 bg-[#E04038]/15"
              />
            )}
            {gateTotals.weapons > 0 && (
              <SummaryPill
                label="Vũ khí mở môn"
                value={`${gateTotals.weapons} cây`}
                accent="text-[#D8B4FE] border-[#A855F7]/40 bg-[#A855F7]/15"
              />
            )}
          </div>
        </div>

        {/* Sub-view filter pills */}
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#202634] pt-3">
          {(
            [
              ['all', 'Tất cả'],
              ['star', 'Nâng sao'],
              ['rank', 'Tăng đẳng'],
              ['gate', 'Bát môn'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setSubTab(k)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                subTab === k
                  ? 'border-[#D4A843]/60 bg-[#D4A843]/20 text-[#F7D57E]'
                  : 'border-[#242B3A] bg-[#0E1118] text-[#98A2B3] hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: STAR UP */}
      {(subTab === 'all' || subTab === 'star') && (
        <section className="kof-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-[#F7D57E]">
              <Star className="h-4 w-4 fill-[#D4A843] text-[#D4A843]" />
              Nâng sao Tư chất 15 (Mảnh {fighterName} / Mảnh vạn năng)
            </h3>
            {onUpdateStars && fromStar !== currentStars && (
              <button
                onClick={() => onUpdateStars(fromStar)}
                className="rounded-lg border border-[#D4A843]/40 bg-[#D4A843]/15 px-2.5 py-1 text-[10px] font-bold text-[#F7D57E]"
              >
                Lưu {fromStar}★ vào tài khoản
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SelectBox
              label="Sao hiện tại"
              value={fromStar}
              onChange={(v) => {
                setFromStar(v);
                if (v > toStar) setToStar(v);
              }}
              options={[3, 4, 5, 6, 7].map((n) => ({ value: n, label: `${n} Sao` }))}
            />
            <SelectBox
              label="Sao mục tiêu"
              value={toStar}
              onChange={(v) => {
                setToStar(v);
                if (v < fromStar) setFromStar(v);
              }}
              options={[3, 4, 5, 6, 7].map((n) => ({ value: n, label: `${n} Sao` }))}
            />
            <div className="flex flex-col justify-center rounded-xl border border-[#D4A843]/40 bg-[#D4A843]/10 px-4 py-2.5">
              <span className="text-[10px] font-semibold uppercase text-[#CBD5E1]">
                Tổng mảnh cần
              </span>
              <span className="text-xl font-black text-[#F7D57E]">
                {totalStarMvn.toLocaleString('vi-VN')} mảnh
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LR_STAR_COSTS.map((step) => {
              const active = step.from >= fromStar && step.to <= toStar;
              return (
                <div
                  key={step.to}
                  className={`rounded-xl border p-3 text-center transition ${
                    active
                      ? 'border-[#D4A843]/60 bg-[#D4A843]/15'
                      : 'border-[#202634] bg-[#0E1118] opacity-55'
                  }`}
                >
                  <div className="text-xs font-bold text-[#CBD5E1]">
                    {step.from}★ → {step.to}★
                  </div>
                  <div className="mt-1 text-lg font-black text-[#F7D57E]">{step.mvn}</div>
                  <div className="text-[10px] text-[#98A2B3]">mảnh</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 2: RANK UP */}
      {(subTab === 'all' || subTab === 'rank') && (
        <section className="kof-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-[#F7D57E]">
              <ArrowUpCircle className="h-4 w-4 text-[#2EA8D9]" />
              Tăng đẳng tư chất 15
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {onUpdateRank && fromRank !== currentRank && (
                <button
                  onClick={() => onUpdateRank(fromRank)}
                  className="rounded-lg border border-[#2EA8D9]/40 bg-[#2EA8D9]/15 px-2.5 py-1 text-[10px] font-bold text-[#7DD3FC]"
                >
                  Lưu đẳng {LR_RANK_TIERS[fromRank]}
                </button>
              )}
              <button
                onClick={() => setShowRankTable((v) => !v)}
                className="flex items-center gap-1 rounded-lg border border-[#242B3A] bg-[#0E1118] px-2.5 py-1 text-[11px] font-bold text-[#CBD5E1] hover:border-[#D4A843]/50"
              >
                {showRankTable ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" /> Thu gọn bảng đầy đủ
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" /> Xem bảng 23 bậc
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectBox
              label="Đẳng hiện tại"
              value={fromRank}
              onChange={(v) => {
                setFromRank(v);
                if (v > toRank) setToRank(v);
              }}
              options={LR_RANK_TIERS.map((lbl, idx) => ({ value: idx, label: lbl }))}
            />
            <SelectBox
              label="Đẳng mục tiêu"
              value={toRank}
              onChange={(v) => {
                setToRank(v);
                if (v < fromRank) setFromRank(v);
              }}
              options={LR_RANK_TIERS.map((lbl, idx) => ({ value: idx, label: lbl }))}
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-[#D4A843]/40 bg-[#0E1118] p-3">
              <div className="text-[10px] font-semibold uppercase text-[#98A2B3]">Tổng Thuốc</div>
              <div className="mt-1 text-lg font-black text-[#F7D57E] sm:text-xl">
                {rankTotals.thuoc.toLocaleString('vi-VN')}
              </div>
            </div>
            <div className="rounded-xl border border-[#2EA8D9]/40 bg-[#0E1118] p-3">
              <div className="text-[10px] font-semibold uppercase text-[#98A2B3]">NL Chính</div>
              <div className="mt-1 text-lg font-black text-[#7DD3FC] sm:text-xl">
                {rankTotals.chinh.toLocaleString('vi-VN')}
              </div>
            </div>
            <div className="rounded-xl border border-[#A855F7]/40 bg-[#0E1118] p-3">
              <div className="text-[10px] font-semibold uppercase text-[#98A2B3]">NL Phụ (×2 loại)</div>
              <div className="mt-1 text-lg font-black text-[#D8B4FE] sm:text-xl">
                {rankTotals.phu.toLocaleString('vi-VN')}
              </div>
              <div className="text-[9px] text-[#7D8798]">mỗi loại</div>
            </div>
          </div>

          {(showRankTable || subTab === 'rank') && (
            <div className="overflow-x-auto rounded-xl border border-[#202634]">
              <table className="w-full min-w-[460px] text-xs">
                <thead className="bg-[#0E1118] text-[11px] font-bold uppercase text-[#98A2B3]">
                  <tr>
                    <th className="px-3 py-2 text-left">Bậc nâng</th>
                    <th className="px-3 py-2 text-right">Thuốc</th>
                    <th className="px-3 py-2 text-right">Chính</th>
                    <th className="px-3 py-2 text-right">Phụ (×2)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C2230]">
                  {LR_RANK_COSTS.map((step) => {
                    const active = step.fromIdx >= fromRank && step.toIdx <= toRank;
                    return (
                      <tr
                        key={step.to}
                        className={active ? 'bg-[#D4A843]/10 text-[#F2F4F8]' : 'text-[#6E7A8E]'}
                      >
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-black ${getRankBadgeCls(step.from)}`}
                            >
                              {step.from}
                            </span>
                            <span className="text-[#647084]">→</span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-black ${step.badgeCls}`}
                            >
                              {step.to}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {step.thuoc.toLocaleString('vi-VN')}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {step.chinh.toLocaleString('vi-VN')}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {step.phu.toLocaleString('vi-VN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* SECTION 3: EIGHT GATES (BÁT MÔN) */}
      {(subTab === 'all' || subTab === 'gate') && (
        <section className="kof-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-[#F7D57E]">
              <DoorOpen className="h-4 w-4 text-[#E04038]" />
              Bát Môn Tư chất 15 → 15+ (chi tiết từng ngọc)
            </h3>
            {onUpdateGates && fromGate !== currentGates && (
              <button
                onClick={() => onUpdateGates(fromGate)}
                className="rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-2.5 py-1 text-[10px] font-bold text-[#7DD3FC]"
              >
                Lưu Môn {fromGate} vào tài khoản
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectBox
              label="Môn hiện tại"
              value={fromGate}
              onChange={(v) => {
                setFromGate(v);
                if (v > toGate) setToGate(v);
              }}
              options={[
                { value: 0, label: 'Chưa mở môn nào' },
                ...LR_GATE_COSTS.map((g) => ({ value: g.gate, label: `Môn ${g.gate} (${g.name})` })),
              ]}
            />
            <SelectBox
              label="Môn mục tiêu"
              value={toGate}
              onChange={(v) => {
                setToGate(v);
                if (v < fromGate) setFromGate(v);
              }}
              options={[
                { value: 0, label: 'Chưa mở môn nào' },
                ...LR_GATE_COSTS.map((g) => ({ value: g.gate, label: `Môn ${g.gate} (${g.name})` })),
              ]}
            />
          </div>

          {/* Gate Totals */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <MiniStat label={`Mảnh ${fighterName}`} value={gateTotals.lrShards.toLocaleString('vi-VN')} accent="text-[#F7D57E]" />
            <MiniStat label="Đá thức tỉnh" value={gateTotals.gems.toLocaleString('vi-VN')} accent="text-[#D8B4FE]" />
            <MiniStat label="Mảnh vạn năng" value={gateTotals.extraShards.toLocaleString('vi-VN')} accent="text-[#FF8882]" />
            <MiniStat label="Rương HH / Sách" value={`${gateTotals.badgeChest} / ${gateTotals.bookChest}`} accent="text-[#7DD3FC]" />
            <MiniStat label="Vũ khí" value={`${gateTotals.weapons}`} accent="text-emerald-300" />
            <MiniStat label="Vàng" value={formatGoldWan(gateTotals.goldWan)} accent="text-amber-300" />
          </div>

          <p className="text-[11px] text-[#7D8798]">
            *Nguồn bảng Bát Môn Tư chất 15: <span className="text-[#CBD5E1]">kofjav.com</span> (Mảnh {fighterName} có thể thay bằng Mảnh vạn năng; cột <em>Mảnh vạn năng</em> là phần bắt buộc riêng ở Lục Môn &amp; Bát Môn).
          </p>

          {/* Per-gate cards */}
          <div className="space-y-2.5">
            {LR_GATE_COSTS.map((gate) => {
              const inRange = gate.gate > fromGate && gate.gate <= toGate;
              const isOpen = expandedGate === gate.gate;
              const gTotal = sumGateBeads(gate.beads);
              return (
                <div
                  key={gate.gate}
                  className={`rounded-2xl border transition ${
                    inRange
                      ? 'border-[#D4A843]/45 bg-[#12161F]'
                      : 'border-[#202634] bg-[#0E1118] opacity-65'
                  }`}
                >
                  <button
                    onClick={() => setExpandedGate(isOpen ? null : gate.gate)}
                    className="flex w-full items-center justify-between gap-3 p-3.5 text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-black ${
                          inRange
                            ? 'border-[#D4A843]/60 bg-[#D4A843]/20 text-[#F7D57E]'
                            : 'border-[#242B3A] bg-[#141821] text-[#7D8798]'
                        }`}
                      >
                        {gate.kanji}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-black text-[#F2F4F8]">{gate.name}</span>
                          <span className="text-[11px] font-semibold text-[#D4A843]">
                            {gate.effect}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#98A2B3]">
                          <span>Mảnh {fighterName}: <strong className="text-[#F7D57E]">{gTotal.lrShards}</strong></span>
                          <span>Đá: <strong className="text-[#D8B4FE]">{gTotal.gems}</strong></span>
                          {gTotal.extraShards > 0 && (
                            <span>Mảnh vạn năng: <strong className="text-[#FF8882]">{gTotal.extraShards}</strong></span>
                          )}
                          {gTotal.weapons > 0 && (
                            <span>VK: <strong className="text-emerald-300">{gTotal.weapons}</strong></span>
                          )}
                          <span>Vàng: <strong className="text-amber-300">{formatGoldWan(gTotal.goldWan)}</strong></span>
                        </div>
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#98A2B3]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#98A2B3]" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-3 border-t border-[#202634] p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#7DD3FC]">Chỉ số: {gate.stats}</span>
                      </div>

                      <div className="rounded-xl border border-[#202634] bg-[#0B0D12] p-3">
                        <div className="mb-1.5 text-[10px] font-black uppercase tracking-wide text-[#D4A843]">
                          Điều kiện khai mở ({gate.name})
                        </div>
                        <ul className="space-y-1 text-[11px] text-[#CBD5E1]">
                          {gate.requirements.map((req, i) => (
                            <li key={i} className="flex gap-2">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#E04038]" />
                              <span>{req}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-[#202634]">
                        <table className="w-full min-w-[460px] text-[11px]">
                          <thead className="bg-[#0B0D12] text-[#98A2B3]">
                            <tr>
                              <th className="px-2.5 py-2 text-left">Ngọc</th>
                              <th className="px-2.5 py-2 text-right">Mảnh {fighterName}</th>
                              <th className="px-2.5 py-2 text-right">Đá TT</th>
                              <th className="px-2.5 py-2 text-right">Mảnh vạn năng</th>
                              <th className="px-2.5 py-2 text-right">HH / Sách / VK</th>
                              <th className="px-2.5 py-2 text-right">Vàng</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1C2230]">
                            {gate.beads.map((b) => {
                              const extras = [
                                b.badgeChest ? `${b.badgeChest} HH` : '',
                                b.bookChest ? `${b.bookChest} Sách` : '',
                                b.weapons ? `${b.weapons} VK` : '',
                              ]
                                .filter(Boolean)
                                .join(' + ');
                              return (
                                <tr key={b.bead} className="text-[#CBD5E1]">
                                  <td className="px-2.5 py-1.5 font-bold text-[#F2F4F8]">
                                    Ngọc {b.bead}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right font-semibold text-[#F7D57E]">
                                    {b.lrShards || '—'}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right text-[#D8B4FE]">
                                    {b.gems || '—'}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right text-[#FF8882]">
                                    {b.extraShards || '—'}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right text-emerald-300">
                                    {extras || '—'}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right text-amber-300">
                                    {b.goldWan} vạn
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function SelectBox({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  options: { value: number; label: string }[];
}) {
  return (
    <label className="space-y-1">
      <span className="text-[11px] font-semibold text-[#98A2B3]">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] px-3 py-2 text-xs font-bold text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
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

function SummaryPill({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className={`rounded-xl border px-3 py-1.5 ${accent}`}>
      <div className="text-[9px] font-semibold uppercase opacity-80">{label}</div>
      <div className="text-sm font-black">{value}</div>
    </div>
  );
}

function MiniStat({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-xl border border-[#202634] bg-[#0E1118] px-2.5 py-2 text-center">
      <div className="text-[9px] font-semibold uppercase text-[#98A2B3]">{label}</div>
      <div className={`mt-0.5 text-sm font-black ${accent}`}>{value}</div>
    </div>
  );
}
