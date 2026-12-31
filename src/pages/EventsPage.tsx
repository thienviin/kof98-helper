import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ExternalLink,
  Search,
  RefreshCw,
  WifiOff,
  Sparkles,
  X,
  ChevronRight,
  Languages,
} from 'lucide-react';

interface Row {
  label?: string;
  text?: string;
  img?: string;
  bullet?: boolean;
}
interface Section {
  title: string;
  rows: Row[];
}
interface EventItem {
  id: string;
  title: string;
  titleVi?: string;
  date: string; // YYYY-MM-DD
  time?: string;
  url: string;
  summary?: string;
  summaryVi?: string;
  content?: Section[];
  contentVi?: Section[];
  translation?: 'done' | 'partial' | 'none';
  thumbnail?: string;
}
interface EventsData {
  lastUpdated: string;
  sourceUrl: string;
  items: EventItem[];
}
type Lang = 'vi' | 'en';

const CACHE_KEY = 'kof98_helper_events_v1';
const LANG_KEY = 'kof98_helper_events_lang';
const NEW_DAYS = 7;

function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function isNew(date: string): boolean {
  const t = Date.parse(date);
  return !Number.isNaN(t) && Date.now() - t <= NEW_DAYS * 86400000 && t <= Date.now() + 2 * 86400000;
}

const hasVi = (it: EventItem) => !!it.titleVi;
const pickTitle = (it: EventItem, lang: Lang) => (lang === 'vi' && it.titleVi ? it.titleVi : it.title);
const pickSummary = (it: EventItem, lang: Lang) =>
  (lang === 'vi' && it.summaryVi ? it.summaryVi : it.summary) || '';
const pickContent = (it: EventItem, lang: Lang) =>
  (lang === 'vi' && it.contentVi?.length ? it.contentVi : it.content) || [];

function LangToggle({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0E111A] p-0.5">
      <Languages className="ml-1.5 h-3.5 w-3.5 text-[#7D8798]" />
      {(['vi', 'en'] as const).map((l) => (
        <button
          key={l}
          onClick={() => onChange(l)}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
            lang === l
              ? 'bg-gradient-to-r from-[#D4A843] to-[#F7D57E] text-[#1A1306]'
              : 'text-[#98A2B3] hover:text-[#F4F0E8]'
          }`}
        >
          {l === 'vi' ? 'Tiếng Việt' : 'English'}
        </button>
      ))}
    </div>
  );
}

function EventModal({
  item,
  lang,
  onLang,
  onClose,
}: {
  item: EventItem;
  lang: Lang;
  onLang: (l: Lang) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const sections = pickContent(item, lang);
  const viMissing = lang === 'vi' && (!hasVi(item) || item.translation !== 'done');

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={pickTitle(item, lang)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#D4A843]/30 bg-[#0B0D14] shadow-[0_0_60px_-12px_rgba(212,168,67,0.35)] sm:max-h-[85vh] sm:rounded-2xl"
      >
        <div className="border-b border-white/[0.08] bg-gradient-to-b from-[#151924] to-[#0E111A] px-4 py-3 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="tabular-nums text-[11px] font-semibold text-[#D4A843]">
                {formatDate(item.date)}
                {item.time ? ` · ${item.time}` : ''}
              </div>
              <h2 className="mt-0.5 break-words text-base font-black text-[#FFE39A] sm:text-lg">
                {pickTitle(item, lang)}
              </h2>
              {lang === 'vi' && item.titleVi && (
                <div className="mt-0.5 break-words text-[11px] text-[#7D8798]">{item.title}</div>
              )}
            </div>
            <button
              onClick={onClose}
              aria-label="Đóng"
              className="kof-btn-surface shrink-0 rounded-lg p-1.5 text-[#98A2B3] hover:text-[#FFE39A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <LangToggle lang={lang} onChange={onLang} />
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="kof-btn-surface flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-[#E2E8F0]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#F7D57E]" />
              Bài gốc
            </a>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {viMissing && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-950/40 px-3 py-2 text-[11px] text-amber-200">
              {hasVi(item)
                ? 'Bản dịch chưa đầy đủ — một số đoạn vẫn là tiếng Anh. Sẽ tự hoàn thiện ở lần đồng bộ sau.'
                : 'Bài này chưa có bản dịch tiếng Việt — đang hiển thị bản gốc tiếng Anh.'}
            </div>
          )}
          {sections.length === 0 && (
            <p className="text-sm text-[#98A2B3]">Chưa có nội dung chi tiết. Hãy mở bài gốc để xem.</p>
          )}
          {sections.map((s, i) => (
            <section key={i} className="kof-card p-3.5">
              {s.title && (
                <h3 className="flex items-center gap-2 text-sm font-black text-[#F7D57E]">
                  <span className="h-3.5 w-1 shrink-0 rounded-full bg-gradient-to-b from-[#F7D57E] to-[#E04038]" />
                  <span className="break-words">{s.title}</span>
                </h3>
              )}
              <div className={`space-y-1.5 ${s.title ? 'mt-2' : ''}`}>
                {s.rows.map((r, j) =>
                  r.img ? (
                    <img
                      key={j}
                      src={r.img}
                      alt=""
                      loading="lazy"
                      className="max-h-80 w-full rounded-lg border border-white/[0.08] object-contain"
                    />
                  ) : (
                    <p key={j} className="break-words text-[13px] leading-relaxed text-[#C9D1DC]">
                      {r.bullet && <span className="mr-1.5 text-[#D4A843]">•</span>}
                      {r.label && <b className="mr-1.5 text-[#FFE39A]">{r.label}:</b>}
                      {r.text}
                    </p>
                  ),
                )}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export function EventsPage() {
  const [data, setData] = useState<EventsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [offlineCache, setOfflineCache] = useState(false);
  const [query, setQuery] = useState('');
  const [tick, setTick] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'vi'));

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
      window.dispatchEvent(new CustomEvent('kof98:local-data-changed'));
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch('./data/events.json', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<EventsData>;
      })
      .then((d) => {
        if (!alive) return;
        setData(d);
        setOfflineCache(false);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(d));
        } catch {
          /* ignore quota */
        }
      })
      .catch(() => {
        if (!alive) return;
        try {
          const raw = localStorage.getItem(CACHE_KEY);
          if (raw) {
            setData(JSON.parse(raw) as EventsData);
            setOfflineCache(true);
          }
        } catch {
          /* ignore */
        }
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [tick]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...(data?.items ?? [])].sort((a, b) =>
      `${b.date}${b.time ?? ''}${b.id}`.localeCompare(`${a.date}${a.time ?? ''}${a.id}`),
    );
    return q
      ? list.filter((i) => `${i.title} ${i.titleVi ?? ''} ${i.summaryVi ?? ''}`.toLowerCase().includes(q))
      : list;
  }, [data, query]);

  const opened = openId ? data?.items.find((i) => i.id === openId) ?? null : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-[#F7D57E]">
            <CalendarDays className="h-6 w-6 text-[#E04038]" />
            Sự kiện
          </h1>
          <p className="mt-1 text-xs text-[#98A2B3]">
            Thông báo từ trang chính thức NPH (bản quốc tế), tự động đồng bộ &amp; dịch sang tiếng Việt.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LangToggle lang={lang} onChange={setLang} />
          <button
            onClick={() => setTick((t) => t + 1)}
            disabled={loading}
            title="Tải lại"
            className="kof-btn-surface rounded-lg p-1.5 text-[#98A2B3] hover:text-[#FFE39A] disabled:opacity-45"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
      {data?.lastUpdated && (
        <div className="tabular-nums -mt-2 text-[11px] text-[#7D8798]">
          {offlineCache && <WifiOff className="mr-1 inline h-3 w-3 text-amber-400" />}
          Cập nhật: {new Date(data.lastUpdated).toLocaleString('vi-VN')}
          {offlineCache && ' (bản lưu offline)'}
        </div>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D8798]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm theo tiêu đề sự kiện..."
          className="kof-input w-full pl-9"
        />
      </div>

      {!loading && items.length === 0 && (
        <div className="kof-card p-6 text-center text-sm text-[#98A2B3]">
          {data ? 'Không có sự kiện nào khớp.' : 'Chưa có dữ liệu sự kiện (và không có bản lưu offline).'}
        </div>
      )}

      <ul className="space-y-2.5">
        {items.map((it) => {
          const title = pickTitle(it, lang);
          const summary = pickSummary(it, lang);
          return (
            <li key={it.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => setOpenId(it.id)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setOpenId(it.id))}
                className="kof-card kof-card-hover cursor-pointer p-3.5 sm:p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {isNew(it.date) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#E04038] to-[#F05A3E] px-2 py-0.5 text-[10px] font-black text-white shadow-[0_0_10px_rgba(224,64,56,0.5)]">
                          <Sparkles className="h-3 w-3" />
                          Mới
                        </span>
                      )}
                      <span className="tabular-nums text-[11px] font-semibold text-[#D4A843]">
                        {formatDate(it.date)}
                        {it.time ? ` · ${it.time}` : ''}
                      </span>
                      {lang === 'vi' && it.translation && it.translation !== 'done' && it.translation !== 'none' && (
                        <span className="rounded-full border border-amber-400/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                          Dịch chưa đủ
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 break-words text-sm font-bold text-[#F4F0E8] sm:text-base">{title}</h2>
                    {lang === 'vi' && it.titleVi && it.titleVi !== it.title && (
                      <div className="break-words text-[11px] text-[#7D8798]">{it.title}</div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <a
                      href={it.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title="Mở bài gốc"
                      className="kof-btn-surface flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-[#E2E8F0]"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-[#F7D57E]" />
                      <span className="hidden sm:inline">Bài gốc</span>
                    </a>
                    <ChevronRight className="h-4 w-4 text-[#7D8798]" />
                  </div>
                </div>
                {summary && (
                  <p className="mt-2 line-clamp-2 break-words text-xs leading-relaxed text-[#98A2B3]">{summary}</p>
                )}
                <div className="mt-2 text-[11px] font-bold text-[#D4A843]">Xem chi tiết →</div>
              </div>
            </li>
          );
        })}
      </ul>

      {opened && <EventModal item={opened} lang={lang} onLang={setLang} onClose={() => setOpenId(null)} />}
    </div>
  );
}
