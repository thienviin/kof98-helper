import { useEffect, useState } from 'react';
import {
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Globe,
  Plus,
  Trash2,
  Youtube,
} from 'lucide-react';
import {
  getAllTrustedSources,
  getAllVerifiedKnowledge,
  loadCustomKnowledgeItems,
  loadCustomTrustedSources,
  saveCustomKnowledgeItems,
  saveCustomTrustedSources,
  type KnowledgeCategory,
  type TrustedSource,
  type VerifiedKnowledgeItem,
} from '../services/aiKnowledgeService';
import { useAppStore } from '../store/useAppStore';

const CATEGORY_OPTIONS: { value: KnowledgeCategory; label: string }[] = [
  { value: 'orochi-power', label: 'Orochi Power' },
  { value: 'server-diff', label: 'Khác biệt Global' },
  { value: 'video-summary', label: 'Tóm tắt YouTube (tnus98...)' },
  { value: 'fighter-note', label: 'Ghi chú Võ sĩ / Kỹ năng' },
  { value: 'mechanic', label: 'Cơ chế game' },
  { value: 'glossary', label: 'Thuật ngữ' },
  { value: 'other', label: 'Khác' },
];

export function AiKnowledgeManager() {
  const { showToast } = useAppStore();
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<'kb' | 'sources'>('kb');
  const [items, setItems] = useState<VerifiedKnowledgeItem[]>([]);
  const [sources, setSources] = useState<TrustedSource[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New KB entry form
  const [showAddKb, setShowAddKb] = useState(false);
  const [category, setCategory] = useState<KnowledgeCategory>('video-summary');
  const [title, setTitle] = useState('');
  const [keywordsRaw, setKeywordsRaw] = useState('');
  const [content, setContent] = useState('');
  const [note, setNote] = useState('');
  const [source, setSource] = useState('tnus98 (YouTube)');
  const [sourceUrl, setSourceUrl] = useState('https://www.youtube.com/@tnus98');

  // New trusted source form
  const [srcName, setSrcName] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcType, setSrcType] = useState<TrustedSource['type']>('youtube');
  const [srcDesc, setSrcDesc] = useState('');

  const reload = async () => {
    const [kb, srcs] = await Promise.all([getAllVerifiedKnowledge(), getAllTrustedSources()]);
    setItems(kb);
    setSources(srcs);
  };

  useEffect(() => {
    void reload();
    const onChange = () => void reload();
    window.addEventListener('kof98-ai-kb-changed', onChange);
    return () => window.removeEventListener('kof98-ai-kb-changed', onChange);
  }, []);

  const handleAddKb = () => {
    if (!title.trim() || !content.trim()) {
      showToast('Vui lòng nhập Tiêu đề và Nội dung kiến thức.', 'warning');
      return;
    }
    const keywords = keywordsRaw
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    const id = `custom-${Date.now().toString(36)}`;
    const entry: VerifiedKnowledgeItem = {
      id,
      category,
      keywords: keywords.length > 0 ? keywords : title.toLowerCase().split(/\s+/).slice(0, 5),
      title: title.trim(),
      content: content.trim(),
      note: note.trim() || undefined,
      source: source.trim() || 'Ghi chú người dùng',
      sourceUrl: sourceUrl.trim() || undefined,
    };
    const next = [...loadCustomKnowledgeItems(), entry];
    saveCustomKnowledgeItems(next);
    setTitle('');
    setKeywordsRaw('');
    setContent('');
    setNote('');
    setShowAddKb(false);
    showToast('Đã thêm vào Kho kiến thức RAG trên máy này!', 'success');
  };

  const handleDeleteCustomKb = (id: string) => {
    const next = loadCustomKnowledgeItems().filter((it) => it.id !== id);
    saveCustomKnowledgeItems(next);
    showToast('Đã xóa mục kiến thức tùy chỉnh.', 'info');
  };

  const handleCopyJson = async (item: VerifiedKnowledgeItem) => {
    const { isCustom: _ignored, ...clean } = item;
    try {
      await navigator.clipboard.writeText(JSON.stringify(clean, null, 2));
      setCopiedId(item.id);
      showToast('Đã copy JSON — có thể dán trực tiếp vào public/data/ai_knowledge.json!', 'success');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast('Không thể copy tự động.', 'warning');
    }
  };

  const handleAddSource = () => {
    if (!srcName.trim() || !srcUrl.trim()) {
      showToast('Vui lòng nhập tên nguồn và đường dẫn URL.', 'warning');
      return;
    }
    let domain = srcUrl.trim();
    try {
      domain = new URL(srcUrl.trim()).hostname.replace(/^www\./, '');
    } catch {
      /* keep raw */
    }
    const entry: TrustedSource = {
      id: `custom-src-${Date.now().toString(36)}`,
      name: srcName.trim(),
      type: srcType,
      domain,
      url: srcUrl.trim(),
      searchUrlTemplate:
        srcType === 'youtube' && srcUrl.includes('youtube.com/@')
          ? `${srcUrl.trim().replace(/\/+$/, '')}/search?query={q}`
          : `https://www.google.com/search?q=site:${domain}+{q}`,
      description: srcDesc.trim() || 'Nguồn cộng đồng do người dùng bổ sung.',
      priority: 10,
    };
    const next = [...loadCustomTrustedSources(), entry];
    saveCustomTrustedSources(next);
    setSrcName('');
    setSrcUrl('');
    setSrcDesc('');
    showToast(`Đã thêm nguồn uy tín "${entry.name}".`, 'success');
  };

  const handleDeleteCustomSource = (id: string) => {
    const next = loadCustomTrustedSources().filter((s) => s.id !== id);
    saveCustomTrustedSources(next);
    showToast('Đã xóa nguồn tùy chỉnh.', 'info');
  };

  const customCount = items.filter((i) => i.isCustom).length;

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0B0E16]/85 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-white/[0.03]"
      >
        <div className="flex items-center gap-2 min-w-0">
          <BookMarked className="h-4 w-4 shrink-0 text-[#D4A843]" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#F4F0E8]">
              Kho kiến thức chuẩn RAG &amp; Nguồn uy tín
            </div>
            <div className="text-[10px] text-[#98A2B3]">
              {items.length} mục đã xác minh{customCount > 0 ? ` (${customCount} ghi chú riêng)` : ''} ·{' '}
              {sources.length} nguồn cộng đồng (tnus98, 98qvtw...)
            </div>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-[#98A2B3]" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-[#98A2B3]" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-white/[0.07] p-3.5 space-y-3">
          {/* Sub-tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#07090F] p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setTab('kb')}
                className={`rounded-lg px-3 py-1 transition ${
                  tab === 'kb'
                    ? 'bg-gradient-to-r from-[#D4A843] to-[#F7D57E] text-[#141006]'
                    : 'text-[#98A2B3] hover:text-[#F4F0E8]'
                }`}
              >
                Kho kiến thức ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('sources')}
                className={`rounded-lg px-3 py-1 transition ${
                  tab === 'sources'
                    ? 'bg-gradient-to-r from-[#D4A843] to-[#F7D57E] text-[#141006]'
                    : 'text-[#98A2B3] hover:text-[#F4F0E8]'
                }`}
              >
                Nguồn uy tín ({sources.length})
              </button>
            </div>

            {tab === 'kb' && (
              <button
                type="button"
                onClick={() => setShowAddKb((v) => !v)}
                className="kof-btn-surface inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-[#FFE39A]"
              >
                <Plus className="h-3.5 w-3.5" />
                {showAddKb ? 'Đóng form' : 'Thêm ghi chú / Transcript'}
              </button>
            )}
          </div>

          {tab === 'kb' ? (
            <div className="space-y-3">
              {showAddKb && (
                <div className="space-y-2.5 rounded-xl border border-[#D4A843]/30 bg-[#101420] p-3">
                  <div className="text-[11px] font-bold text-[#FFE39A]">
                    Bổ sung kiến thức mới (từ ảnh game, video tnus98 hoặc wiki)
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as KnowledgeCategory)}
                      className="kof-input rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      {CATEGORY_OPTIONS.map((c) => (
                        <option key={c.value} value={c.value} className="bg-[#11141C]">
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={keywordsRaw}
                      onChange={(e) => setKeywordsRaw(e.target.value)}
                      placeholder="Từ khóa (ngăn cách dấu phẩy, VD: ash, wind 2, tnus98)"
                      className="kof-input rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Tiêu đề ngắn gọn (VD: Đánh giá Ash XV từ video tnus98)"
                    className="kof-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <textarea
                    rows={3}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Nội dung đã xác minh hoặc tóm tắt transcript video..."
                    className="kof-input w-full rounded-lg p-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Lưu ý sai lệch bản Global / mẹo (tùy chọn)"
                    className="kof-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={source}
                      onChange={(e) => setSource(e.target.value)}
                      placeholder="Tên nguồn (VD: tnus98 YouTube / Ảnh game)"
                      className="kof-input rounded-lg px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={sourceUrl}
                      onChange={(e) => setSourceUrl(e.target.value)}
                      placeholder="Link video / trang nguồn hoặc ./images/..."
                      className="kof-input rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddKb}
                    className="kof-btn-primary rounded-xl px-3.5 py-1.5 text-xs"
                  >
                    Lưu vào RAG máy này
                  </button>
                </div>
              )}

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-white/[0.06] bg-[#121622] p-2.5 text-[11px] space-y-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-[#D4A843]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#FFE39A]">
                            {item.category}
                          </span>
                          {item.isCustom && (
                            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                              Tùy chỉnh
                            </span>
                          )}
                          <span className="font-bold text-[#F4F0E8]">{item.title}</span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleCopyJson(item)}
                          title="Copy JSON để dán vào public/data/ai_knowledge.json"
                          className="rounded-md p-1 text-[#98A2B3] hover:bg-white/[0.06] hover:text-[#FFE39A]"
                        >
                          {copiedId === item.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomKb(item.id)}
                            title="Xóa mục tùy chỉnh"
                            className="rounded-md p-1 text-[#98A2B3] hover:bg-white/[0.06] hover:text-[#FF8882]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="line-clamp-2 text-[#CBD5E1]">{item.content}</p>
                    <div className="text-[10px] text-[#7D8798]">
                      Nguồn: <span className="text-[#98A2B3]">{item.source}</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-[#7D8798]">
                Mẹo: Mục mặc định nằm trong <code className="text-[#7DD3FC]">public/data/ai_knowledge.json</code> (tách riêng khỏi{' '}
                <code className="text-[#98A2B3]">knowledge.json</code> của 98qvtw nên không bị auto-sync ghi đè). Bấm nút Copy để dán mục mới vào repo dùng cho mọi thiết bị.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                {sources.map((src) => (
                  <div
                    key={src.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#121622] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {src.type === 'youtube' ? (
                        <Youtube className="h-4 w-4 shrink-0 text-red-400" />
                      ) : (
                        <Globe className="h-4 w-4 shrink-0 text-sky-400" />
                      )}
                      <div className="min-w-0">
                        <div className="truncate font-bold text-[#F4F0E8]">{src.name}</div>
                        <div className="truncate text-[10px] text-[#98A2B3]">{src.description}</div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg p-1.5 text-[#98A2B3] hover:bg-white/[0.06] hover:text-[#FFE39A]"
                        title="Mở nguồn"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      {src.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomSource(src.id)}
                          className="rounded-lg p-1.5 text-[#98A2B3] hover:bg-white/[0.06] hover:text-[#FF8882]"
                          title="Xóa nguồn tùy chỉnh"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 rounded-xl border border-white/[0.07] bg-[#101420] p-2.5">
                <div className="text-[11px] font-bold text-[#CBD5E1]">Thêm nguồn tham khảo riêng</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={srcName}
                    onChange={(e) => setSrcName(e.target.value)}
                    placeholder="Tên nguồn (VD: Kênh KOF ABC)"
                    className="kof-input rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="url"
                    value={srcUrl}
                    onChange={(e) => setSrcUrl(e.target.value)}
                    placeholder="https://..."
                    className="kof-input rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={srcType}
                    onChange={(e) => setSrcType(e.target.value as TrustedSource['type'])}
                    className="kof-input rounded-lg px-2.5 py-1.5 text-xs"
                  >
                    <option value="youtube" className="bg-[#11141C]">YouTube</option>
                    <option value="wiki" className="bg-[#11141C]">Wiki / Web</option>
                    <option value="community" className="bg-[#11141C]">Cộng đồng</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={srcDesc}
                    onChange={(e) => setSrcDesc(e.target.value)}
                    placeholder="Mô tả ngắn (tùy chọn)"
                    className="kof-input flex-1 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddSource}
                    className="kof-btn-surface rounded-lg px-3 py-1.5 text-xs font-bold text-[#FFE39A]"
                  >
                    Thêm
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
