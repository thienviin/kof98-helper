import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  ExternalLink,
  Layers,
  ListTree,
  NotebookPen,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { OrochiPowerShowcase } from '../components/OrochiPowerShowcase';
import { OROCHI_FEATURE_ID } from '../data/orochiPower';
import type { FeatureCategory } from '../types';

const FEATURE_CAT_LABEL: Record<FeatureCategory, string> = {
  power: 'Tính năng lực chiến',
  mode: 'Chế độ chơi',
  other: 'Tính năng khác',
};

export function FeatureDetailPage() {
  const { id } = useParams<{ id: string }>();
  const decodedId = id ? decodeURIComponent(id) : '';
  const { features, featureNotes, setFeatureNote, showToast } = useAppStore();

  const index = useMemo(
    () => features.findIndex((f) => f.id === decodedId),
    [features, decodedId]
  );
  const feature = index !== -1 ? features[index] : undefined;
  const prevFeature = index > 0 ? features[index - 1] : undefined;
  const nextFeature = index !== -1 && index < features.length - 1 ? features[index + 1] : undefined;

  const existingNote = feature ? featureNotes[feature.id] || '' : '';
  const [noteDraft, setNoteDraft] = useState(existingNote);

  useEffect(() => {
    setNoteDraft(existingNote);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [feature?.id, existingNote]);

  if (!feature) {
    return (
      <div className="kof-card rounded-2xl p-10 text-center">
        <p className="text-sm text-[#98A2B3]">Không tìm thấy thông tin tính năng này.</p>
        <Link
          to="/knowledge?tab=features"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#D4A843] px-4 py-2 text-xs font-black text-[#0B0D12]"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách tính năng
        </Link>
      </div>
    );
  }

  const tocItems = feature.sections
    .map((sec, idx) => ({ idx, heading: sec.heading }))
    .filter((item) => Boolean(item.heading));

  const saveNote = async () => {
    await setFeatureNote(feature.id, noteDraft);
    showToast(`Đã lưu ghi chú cho "${feature.nameVi}"`, 'success');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/knowledge?tab=features"
          className="kof-btn-surface inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#E2E8F0]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Danh sách tính năng
        </Link>
        <a
          href={feature.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7D8798] hover:text-[#D4A843]"
        >
          Xem trang gốc 98qvtw.com
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Hero Header Card */}
      <div className="kof-card relative overflow-hidden rounded-2xl p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#D4A843]/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          {feature.imageUrl && (
            <div className="h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-[#D4A843]/40 bg-[#0B0D14] shadow-[0_8px_24px_-12px_rgba(212,168,67,0.55)]">
              <img
                src={feature.imageUrl}
                alt={feature.nameVi}
                className="h-full w-full object-cover object-center"
              />
            </div>
          )}
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#D4A843]/40 bg-[#D4A843]/15 px-2.5 py-0.5 text-[11px] font-black text-[#FFE39A]">
                <Layers className="h-3 w-3" />
                {FEATURE_CAT_LABEL[feature.category]}
              </span>
              {feature.unlockDay !== null && (
                <span className="tabular-nums inline-flex items-center gap-1 rounded-lg border border-[#D4A843]/30 bg-[#0E1118] px-2.5 py-0.5 text-[11px] font-semibold text-[#F7D57E]">
                  <CalendarClock className="h-3 w-3" />
                  Mở: Server {feature.unlockDay} ngày
                </span>
              )}
              {feature.unlockLevel !== null && (
                <span className="tabular-nums rounded-lg border border-[#2EA8D9]/40 bg-[#2EA8D9]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#7DD3FC]">
                  Lv {feature.unlockLevel}
                </span>
              )}
            </div>

            <div>
              <h1 className="text-2xl font-black tracking-tight text-[#FFE39A] sm:text-3xl">
                {feature.nameVi}
              </h1>
              {feature.nameZh && (
                <p className="mt-1 text-sm text-[#98A2B3]">{feature.nameZh}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Orochi Power Talent & In-Game Screenshots Showcase */}
      {feature.id === OROCHI_FEATURE_ID && <OrochiPowerShowcase />}

      {/* Table of Contents (if >= 2 headings) */}
      {tocItems.length >= 2 && (
        <div className="kof-card rounded-2xl p-4 sm:p-5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-[#D4A843]">
            <ListTree className="h-4 w-4" />
            Mục lục nhanh
          </div>
          <div className="flex flex-wrap gap-2">
            {tocItems.map((item) => (
              <button
                key={item.idx}
                onClick={() => {
                  const el = document.getElementById(`feature-sec-${item.idx}`);
                  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="rounded-lg border border-[#242B3A] bg-[#0E1118] px-2.5 py-1.5 text-left text-xs font-medium text-[#CBD5E1] transition hover:border-[#D4A843]/50 hover:text-[#F7D57E]"
              >
                {item.heading}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Full Readable Content */}
      <article className="kof-card rounded-2xl p-5 sm:p-7">
        {feature.sections.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#98A2B3]">
            Chưa có nội dung văn bản chi tiết cho tính năng này. Bạn có thể mở{' '}
            <a
              href={feature.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[#F7D57E] underline"
            >
              trang gốc 98qvtw.com
            </a>{' '}
            để xem hình ảnh hướng dẫn.
          </div>
        ) : (
          <div className="space-y-6">
            {feature.sections.map((sec, sIdx) => (
              <section
                key={sIdx}
                id={`feature-sec-${sIdx}`}
                className="scroll-mt-20 space-y-2.5"
              >
                {sec.heading && (
                  <h2 className="border-b border-[#202634] pb-2 text-base font-black text-[#F7D57E] sm:text-lg">
                    {sec.heading}
                  </h2>
                )}
                <div className="space-y-2 text-[14px] leading-relaxed text-[#D7DEE9]">
                  {sec.lines.map((line, lIdx) => {
                    const isBullet = /^[-•*]\s+/.test(line);
                    const isNumberedSub = /^\d+[.)]\s+/.test(line) && line.length > 2;
                    if (isBullet) {
                      return (
                        <div key={lIdx} className="flex gap-2.5 pl-1">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E04038]" />
                          <span>{line.replace(/^[-•*]\s+/, '')}</span>
                        </div>
                      );
                    }
                    if (isNumberedSub) {
                      return (
                        <p key={lIdx} className="pl-1 font-medium text-[#E5EAF2]">
                          {line}
                        </p>
                      );
                    }
                    return <p key={lIdx}>{line}</p>;
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </article>

      {/* Personal Note Card */}
      <div className="kof-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-amber-300">
          <NotebookPen className="h-4 w-4" />
          Ghi chú cá nhân (tùy chọn)
        </div>
        <textarea
          rows={3}
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          placeholder="Ghi lại mẹo riêng hoặc điểm khác biệt nếu có..."
          className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] p-3 text-xs leading-relaxed text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
        />
        <button
          onClick={saveNote}
          className="kof-btn-primary rounded-xl px-4 py-2 text-xs"
        >
          Lưu ghi chú
        </button>
      </div>

      {/* Prev / Next Feature Navigation */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {prevFeature ? (
          <Link
            to={`/feature/${encodeURIComponent(prevFeature.id)}`}
            className="kof-card kof-card-hover flex items-center gap-3 rounded-2xl p-4"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 text-[#D4A843]" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase text-[#7D8798]">Tính năng trước</div>
              <div className="truncate text-sm font-bold text-[#F2F4F8]">{prevFeature.nameVi}</div>
            </div>
          </Link>
        ) : (
          <div />
        )}
        {nextFeature && (
          <Link
            to={`/feature/${encodeURIComponent(nextFeature.id)}`}
            className="kof-card kof-card-hover flex items-center justify-end gap-3 rounded-2xl p-4 text-right"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase text-[#7D8798]">Tính năng tiếp</div>
              <div className="truncate text-sm font-bold text-[#F2F4F8]">{nextFeature.nameVi}</div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#D4A843]" />
          </Link>
        )}
      </div>
    </div>
  );
}
