import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  RotateCcw,
  Sparkles,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  DEFAULT_OROCHI_BUILD,
  OROCHI_ELEMENTS,
  loadOrochiBuild,
  saveOrochiBuild,
  type OrochiBranchChoice,
  type OrochiBuild,
  type OrochiElementId,
  type OrochiTalent,
} from '../data/orochiPower';

const TIER_LABELS: Record<1 | 2 | 3, { title: string; subtitle: string }> = {
  3: { title: 'Tầng 3 · Biến đổi', subtitle: 'Hàng trên cùng — chỉ số vĩnh viễn + nâng cấp nhánh' },
  2: { title: 'Tầng 2 · Trung cấp', subtitle: 'Hàng giữa — hiệu ứng chiến thuật cốt lõi' },
  1: { title: 'Tầng 1 · Cơ bản', subtitle: 'Hàng dưới cùng — mở sớm nhất theo năng lượng' },
};

export function OrochiPowerShowcase() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('element') as OrochiElementId | null;
  const validInitial = OROCHI_ELEMENTS.some((e) => e.id === initialParam)
    ? (initialParam as OrochiElementId)
    : 'earth';

  const [activeId, setActiveId] = useState<OrochiElementId>(validInitial);
  const [build, setBuild] = useState<OrochiBuild>(() => loadOrochiBuild());
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    const onRemote = () => setBuild(loadOrochiBuild());
    window.addEventListener('kof98:orochi-build-updated', onRemote);
    return () => window.removeEventListener('kof98:orochi-build-updated', onRemote);
  }, []);

  useEffect(() => {
    if (initialParam && OROCHI_ELEMENTS.some((e) => e.id === initialParam)) {
      setActiveId(initialParam);
    }
  }, [initialParam]);

  const element = OROCHI_ELEMENTS.find((e) => e.id === activeId) ?? OROCHI_ELEMENTS[0];
  const cfg = build[element.id];

  const selectElement = (id: OrochiElementId) => {
    setActiveId(id);
    setSearchParams({ element: id }, { replace: true });
  };

  const setTierChoice = (tier: 1 | 2 | 3, choice: OrochiBranchChoice) => {
    const key = tier === 1 ? 't1' : tier === 2 ? 't2' : 't3';
    const next: OrochiBuild = {
      ...build,
      [element.id]: { ...build[element.id], [key]: choice },
    };
    setBuild(next);
    saveOrochiBuild(next);
  };

  const resetBuild = () => {
    const next = structuredClone(DEFAULT_OROCHI_BUILD);
    setBuild(next);
    saveOrochiBuild(next);
  };

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i === null ? null : (i + 5) % 6));
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? null : (i + 1) % 6));
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [lightboxIdx]);

  const lightboxTalent: OrochiTalent | null =
    lightboxIdx !== null ? element.talents[lightboxIdx] ?? null : null;

  return (
    <section className="space-y-4">
      {/* Top Interactive Banner */}
      <div className="kof-card relative overflow-hidden rounded-2xl p-4 sm:p-5">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#D4A843]/12 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A843]/35 bg-[#D4A843]/12 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FFE39A]">
              <Sparkles className="h-3 w-3" />
              Ảnh chụp thực tế trong game · 8 Nguyên tố · 48 Thiên phú
            </div>
            <h2 className="mt-2 text-lg font-black tracking-tight text-[#F4F0E8] sm:text-xl">
              Cây thiên phú &amp; Buff theo vị trí đội hình
            </h2>
            <p className="mt-0.5 text-xs text-[#98A2B3]">
              Chọn nhánh thiên phú bạn đang dùng — lựa chọn sẽ tự động đồng bộ sang tab{' '}
              <strong className="text-[#F7D57E]">Đội hình</strong> để xem chính xác buff cho từng võ sĩ (Ô 1–6).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={resetBuild}
              className="kof-btn-surface inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#CBD5E1]"
              title="Đặt lại nhánh gợi ý mặc định"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Mặc định
            </button>
            <Link
              to="/team"
              className="kof-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
            >
              <Users className="h-3.5 w-3.5" />
              Xem trong Đội hình
            </Link>
          </div>
        </div>

        {/* 8-Element Tactical Selector */}
        <div
          role="tablist"
          aria-label="Chọn nguyên tố Sức mạnh Orochi"
          className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8"
        >
          {OROCHI_ELEMENTS.map((el) => {
            const active = el.id === element.id;
            return (
              <button
                key={el.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => selectElement(el.id)}
                className={`group flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all duration-150 active:scale-[0.98] ${
                  active
                    ? `${el.accentBorder} ${el.accentBg} ${el.accentGlow}`
                    : 'border-white/[0.07] bg-[#0E1118]/90 hover:border-white/[0.16] hover:bg-[#141926]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className={`text-xs font-black ${active ? el.accentText : 'text-[#E2E8F0]'}`}>
                    {el.order}. {el.nameVi}
                  </span>
                  <span
                    className={`tabular-nums rounded px-1.5 py-0.5 text-[9px] font-black ${
                      active
                        ? 'bg-black/35 text-white'
                        : 'bg-white/[0.05] text-[#7D8798]'
                    }`}
                  >
                    {el.slotIndex !== null ? `Ô ${el.slotIndex + 1}` : 'Đội'}
                  </span>
                </div>
                <span className="mt-0.5 text-[10px] text-[#7D8798]">{el.nameEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Element Meta Strip */}
      <div className={`kof-card rounded-2xl border p-4 ${element.accentBorder}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-lg border px-2 py-0.5 text-xs font-black ${element.accentBorder} ${element.accentBg} ${element.accentText}`}
              >
                {element.order}. {element.nameVi} ({element.nameEn})
              </span>
              <span className="rounded-lg border border-white/[0.08] bg-[#0E1118] px-2 py-0.5 text-xs font-bold text-[#FFE39A]">
                {element.targetLabel}
              </span>
            </div>
            <p className="text-xs text-[#CBD5E1]">{element.roleHint}</p>
          </div>
          <div className="space-y-1 text-[11px] text-[#98A2B3] sm:text-right">
            <div>
              <span className="font-semibold text-[#D4A843]">Mở khóa:</span> {element.unlockCondition}
            </div>
            <div>
              <span className="font-semibold text-[#7DD3FC]">Chỉ số ô ngọc:</span> {element.orbBonus}
            </div>
          </div>
        </div>
      </div>

      {/* 3-Tier Talent Tree (Tier 3 top -> Tier 1 bottom, matching in-game tree) */}
      <div className="space-y-4">
        {([3, 2, 1] as const).map((tier) => {
          const left = element.talents.find((t) => t.tier === tier && t.side === 'left')!;
          const right = element.talents.find((t) => t.tier === tier && t.side === 'right')!;
          const choice = tier === 1 ? cfg.t1 : tier === 2 ? cfg.t2 : cfg.t3;
          const meta = TIER_LABELS[tier];

          return (
            <div key={tier} className="kof-card rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-2.5">
                <div>
                  <h3 className="text-sm font-black text-[#FFE39A]">{meta.title}</h3>
                  <p className="text-[11px] text-[#7D8798]">{meta.subtitle}</p>
                </div>
                <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B0D14] p-0.5 text-[11px] font-bold">
                  {(
                    [
                      ['left', 'Trái'],
                      ['right', 'Phải'],
                      ['both', 'Cả 2 (Trượng)'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTierChoice(tier, val)}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        choice === val
                          ? 'bg-gradient-to-r from-[#D4A843] to-[#F7D57E] text-[#141006]'
                          : 'text-[#98A2B3] hover:text-[#F4F0E8]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {[left, right].map((talent) => {
                  const isSelected = choice === 'both' || choice === talent.side;
                  const flatIdx = element.talents.findIndex((t) => t.id === talent.id);
                  return (
                    <article
                      key={talent.id}
                      onClick={() =>
                        setTierChoice(
                          tier,
                          choice === 'both' ? (talent.side === 'left' ? 'right' : 'left') : talent.side,
                        )
                      }
                      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border transition-all duration-200 ${
                        isSelected
                          ? `${element.accentBorder} bg-gradient-to-b from-[#171C2A] to-[#0E121C] ${element.accentGlow}`
                          : 'border-white/[0.06] bg-[#0C0F17]/80 opacity-80 hover:border-white/[0.15] hover:opacity-100'
                      }`}
                    >
                      {/* Framed Original In-Game Screenshot (100% pixel accurate) */}
                      <div className="relative overflow-hidden border-b border-white/[0.07] bg-[#07090F] p-2">
                        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0D14]">
                          <img
                            src={talent.imageUrl}
                            alt={`${talent.nameVi} (${talent.codeEn})`}
                            loading="lazy"
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightboxIdx(flatIdx);
                            }}
                            aria-label={`Phóng to ảnh ${talent.codeEn}`}
                            className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B0D14]/88 px-2 py-1 text-[10px] font-bold text-[#F4F0E8] backdrop-blur-md transition hover:border-[#D4A843]/70 hover:text-[#FFE39A]"
                          >
                            <ZoomIn className="h-3 w-3 text-[#F7D57E]" />
                            Phóng to
                          </button>
                        </div>
                      </div>

                      {/* Structured Text & Status */}
                      <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-black text-[#CBD5E1]">
                                {talent.codeEn}
                              </span>
                              <h4 className="text-sm font-black text-[#F4F0E8]">{talent.nameVi}</h4>
                            </div>
                            {isSelected ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                <CheckCircle2 className="h-3 w-3" />
                                Đang chọn
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-[#7D8798]">
                                Bấm để chọn
                              </span>
                            )}
                          </div>

                          <p className="text-xs leading-relaxed text-[#D0D7E2]">{talent.descVi}</p>
                        </div>

                        {talent.serverNote && (
                          <div className="flex items-start gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                            <span>{talent.serverNote}</span>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Full-Resolution Screenshot Lightbox */}
      {lightboxTalent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxTalent.nameVi}
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/82 p-3 backdrop-blur-sm sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#D4A843]/40 bg-[#0B0D14] shadow-[0_0_60px_-10px_rgba(212,168,67,0.4)]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#131722] px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-black ${element.accentText}`}>
                    {element.nameVi} · {lightboxTalent.codeEn}
                  </span>
                  <span className="text-[11px] text-[#7D8798]">
                    Tầng {lightboxTalent.tier} ({lightboxTalent.side === 'left' ? 'Trái' : 'Phải'})
                  </span>
                </div>
                <h3 className="truncate text-sm font-black text-[#FFE39A] sm:text-base">
                  {lightboxTalent.nameVi}
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLightboxIdx((i) => (i === null ? null : (i + 5) % 6))}
                  aria-label="Ảnh trước"
                  className="kof-btn-surface rounded-lg p-1.5 text-[#CBD5E1]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((i) => (i === null ? null : (i + 1) % 6))}
                  aria-label="Ảnh tiếp"
                  className="kof-btn-surface rounded-lg p-1.5 text-[#CBD5E1]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Đóng"
                  className="kof-btn-surface rounded-lg p-1.5 text-[#CBD5E1]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-4 space-y-3">
              <div className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#06070B] p-2">
                <img
                  src={lightboxTalent.imageUrl}
                  alt={lightboxTalent.nameVi}
                  className="mx-auto max-h-[52vh] w-full object-contain"
                />
              </div>
              <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#111520] p-3.5">
                <p className="text-xs leading-relaxed text-[#E5EAF2]">{lightboxTalent.descVi}</p>
                <p className="border-t border-white/[0.06] pt-2 text-[11px] leading-relaxed text-[#98A2B3]">
                  <strong className="text-[#CBD5E1]">Bản gốc trong game:</strong> {lightboxTalent.descEn}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
