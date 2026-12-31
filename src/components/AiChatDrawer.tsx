import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Send,
  X,
  Settings,
  Trash2,
  Loader2,
  AlertTriangle,
  Sparkles,
  BookOpen,
  ExternalLink,
  Globe,
  Youtube,
  Search,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { ConfirmDialog } from './ConfirmDialog';
import {
  getProviderPreset,
  loadAiConfig,
  sendAiChatMessage,
  type AiConfig,
  type ChatMessage,
} from '../services/aiService';

const QUICK_PROMPTS = [
  'Wind·II (Vết gió · Nhanh) ở Ô 4 hồi nộ cho ai?',
  'Phân tích đội hình hiện tại của tôi & buff Orochi Power',
  'Mở Lục Môn SMAX tướng Tư chất 15 cần bao nhiêu nguyên liệu?',
  'Sự khác biệt bản Global ở Sức mạnh Orochi là gì?',
];

function renderMarkdownLite(text: string) {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    const isBullet = /^[-*•]\s+/.test(trimmed);
    const content = isBullet ? trimmed.replace(/^[-*•]\s+/, '') : line;
    const parts = content.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\)|https?:\/\/[^\s)]+)/g);
    const rendered = parts.map((p, pi) => {
      if (p.startsWith('**') && p.endsWith('**')) {
        return (
          <strong key={pi} className="font-bold text-[#F7D57E]">
            {p.slice(2, -2)}
          </strong>
        );
      }
      if (p.startsWith('`') && p.endsWith('`')) {
        return (
          <code key={pi} className="rounded bg-[#0B0D12] px-1 py-0.5 font-mono text-[11px] text-[#7DD3FC]">
            {p.slice(1, -1)}
          </code>
        );
      }
      const mdLink = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(p);
      if (mdLink) {
        return (
          <a
            key={pi}
            href={mdLink[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#7DD3FC] underline decoration-[#7DD3FC]/40 hover:text-[#FFE39A]"
          >
            {mdLink[1]}
          </a>
        );
      }
      if (/^https?:\/\//.test(p)) {
        const cleanUrl = p.replace(/[.,;!?]+$/, '');
        const trailing = p.slice(cleanUrl.length);
        return (
          <span key={pi}>
            <a
              href={cleanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all font-medium text-[#7DD3FC] underline decoration-[#7DD3FC]/40 hover:text-[#FFE39A]"
            >
              {cleanUrl}
            </a>
            {trailing}
          </span>
        );
      }
      return <span key={pi}>{p}</span>;
    });

    if (isBullet) {
      return (
        <div key={i} className="flex gap-2 pl-1">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4A843]" />
          <span>{rendered}</span>
        </div>
      );
    }
    if (!trimmed) return <div key={i} className="h-1.5" />;
    return <p key={i}>{rendered}</p>;
  });
}

export function AiChatDrawer() {
  const { fighters, strikers, features, knowledge, season, userRoster, savedTeams } =
    useAppStore();

  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<AiConfig>(() => loadAiConfig());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmClearChat, setConfirmClearChat] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => setConfig(loadAiConfig());
    window.addEventListener('kof98-ai-config-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('kof98-ai-config-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setConfig(loadAiConfig());
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length, loading]);

  const activePreset = getProviderPreset(config.activeProvider);
  const activeSettings = config.providers[config.activeProvider];
  const hasKey = Boolean(activeSettings?.apiKey?.trim());
  const activeModel = activeSettings?.model || activePreset.defaultModel || 'Chưa đặt model';
  const backupReadyCount = config.autoFallbackOn429
    ? config.fallbackOrder.filter(
        (id) => id !== config.activeProvider && Boolean(config.providers[id]?.apiKey?.trim())
      ).length
    : 0;

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;
    if (!hasKey) {
      setError('Vui lòng nhập API Key trong trang Tài khoản trước khi trò chuyện.');
      return;
    }

    const userMsg: ChatMessage = {
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError('');
    setLoading(true);

    try {
      const reply = await sendAiChatMessage(config, nextHistory, {
        fighters,
        strikers,
        features,
        knowledge,
        season,
        userRoster,
        savedTeams,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: reply.content,
          timestamp: new Date().toISOString(),
          providerLabel: reply.providerLabel,
          model: reply.model,
          fallbackNotice: reply.fallbackNotice,
          citations: reply.citations,
          suggestedLinks: reply.suggestedLinks,
          usedWebSearch: reply.usedWebSearch,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối AI.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Chat Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Hỏi Trợ lý AI"
          className="kof-btn-primary fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full px-4 py-2.5 text-xs shadow-2xl md:bottom-6 md:right-6"
        >
          <Bot className="h-4 w-4" />
          <span>Hỏi AI</span>
        </button>
      )}

      {/* Chat Panel */}
      {open && (
        <div className="fixed inset-x-2 bottom-20 top-16 z-50 flex flex-col overflow-hidden rounded-2xl border border-[#D4A843]/40 bg-[#0D1018]/96 shadow-[inset_0_1px_0_rgba(255,235,180,0.16),0_28px_60px_-20px_rgba(0,0,0,0.92)] backdrop-blur-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-auto sm:h-[580px] sm:w-[410px]">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[#242B3A] bg-[#141821] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#D4A843] to-[#E04038] text-[#0B0D12]">
                <Bot className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-[#FFE39A]">Trợ lý AI KOF'98</span>
                  {backupReadyCount > 0 && (
                    <span className="rounded border border-emerald-400/35 bg-emerald-500/15 px-1 py-0.5 text-[9px] font-bold text-emerald-300">
                      +{backupReadyCount} dự phòng
                    </span>
                  )}
                </div>
                <div className="truncate text-[10px] text-[#98A2B3]">
                  {activePreset.label} · <span className="font-mono text-[#CBD5E1]">{activeModel}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  onClick={() => setConfirmClearChat(true)}
                  title="Xóa hội thoại"
                  className="rounded-lg p-1.5 text-[#98A2B3] hover:bg-[#1C2230] hover:text-[#E04038]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <Link
                to="/account"
                onClick={() => setOpen(false)}
                title="Cấu hình Trợ lý AI"
                className="rounded-lg p-1.5 text-[#98A2B3] hover:bg-[#1C2230] hover:text-[#F7D57E]"
              >
                <Settings className="h-4 w-4" />
              </Link>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-[#98A2B3] hover:bg-[#1C2230] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Missing API Key Banner */}
          {!hasKey && (
            <div className="flex items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-200">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                <span className="truncate">Chưa nhập key {activePreset.label}.</span>
              </div>
              <Link
                to="/account"
                onClick={() => setOpen(false)}
                className="shrink-0 rounded-lg bg-[#D4A843] px-2.5 py-1 text-[10px] font-black text-[#0B0D12]"
              >
                Cấu hình
              </Link>
            </div>
          )}

          {/* Message List */}
          <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3 text-xs leading-relaxed">
            {messages.length === 0 && (
              <div className="space-y-3 py-4">
                <div className="text-center">
                  <Sparkles className="mx-auto h-7 w-7 text-[#D4A843]" />
                  <p className="mt-2 font-bold text-[#F2F4F8]">
                    Hỏi bất cứ điều gì về KOF'98 UM OL
                  </p>
                  <p className="mt-1 text-[11px] text-[#98A2B3]">
                    AI tự nạp dữ liệu võ sĩ, viện trợ, tính năng, nguyên liệu &amp; đội hình của bạn để trả lời sát thực tế.
                  </p>
                </div>
                <div className="space-y-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      onClick={() => handleSend(q)}
                      disabled={!hasKey}
                      className="w-full rounded-xl border border-[#242B3A] bg-[#141821] px-3 py-2 text-left text-[11px] font-medium text-[#CBD5E1] transition hover:border-[#D4A843]/50 hover:text-[#F7D57E] disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'} gap-1`}
              >
                {m.role === 'assistant' && m.fallbackNotice && (
                  <div className="max-w-[90%] rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-[10px] font-medium text-amber-200">
                    {m.fallbackNotice}
                  </div>
                )}
                <div
                  className={`max-w-[88%] space-y-1 rounded-2xl px-3.5 py-2.5 ${
                    m.role === 'user'
                      ? 'border border-[#D4A843]/40 bg-gradient-to-r from-[#D4A843]/25 to-[#E04038]/20 text-[#F4F0E8]'
                      : 'border border-white/[0.08] bg-[#141821] text-[#D7DEE9]'
                  }`}
                >
                  {m.role === 'assistant' ? renderMarkdownLite(m.content) : m.content}
                </div>

                {/* Verified RAG & Web Grounding Citations */}
                {m.role === 'assistant' && m.citations && m.citations.length > 0 && (
                  <div className="max-w-[92%] space-y-1 pt-0.5">
                    <div className="px-1 text-[9px] font-bold uppercase tracking-wider text-[#7D8798]">
                      Nguồn trích dẫn
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {m.citations.slice(0, 5).map((c, ci) => {
                        const isExternal = Boolean(c.sourceUrl && /^https?:\/\//.test(c.sourceUrl));
                        const isInternalRoute = Boolean(c.sourceUrl && c.sourceUrl.startsWith('#/'));
                        const isLocalAsset = Boolean(c.sourceUrl && c.sourceUrl.startsWith('./'));
                        const Icon = c.kind === 'web' ? Globe : BookOpen;
                        const inner = (
                          <>
                            <Icon className="h-3 w-3 shrink-0 text-[#D4A843]" />
                            <span className="max-w-[200px] truncate">{c.source}</span>
                            {(isExternal || isLocalAsset) && (
                              <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-75" />
                            )}
                          </>
                        );
                        const cls =
                          'inline-flex items-center gap-1 rounded-lg border border-[#D4A843]/30 bg-[#131722] px-2 py-0.5 text-[10px] font-semibold text-[#E2E8F0] transition hover:border-[#D4A843]/70 hover:text-[#FFE39A]';
                        if (isExternal || isLocalAsset) {
                          return (
                            <a
                              key={ci}
                              href={c.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={c.title}
                              className={cls}
                            >
                              {inner}
                            </a>
                          );
                        }
                        if (isInternalRoute) {
                          return (
                            <Link
                              key={ci}
                              to={c.sourceUrl!.slice(1)}
                              onClick={() => setOpen(false)}
                              title={c.title}
                              className={cls}
                            >
                              {inner}
                            </Link>
                          );
                        }
                        return (
                          <span key={ci} title={c.title} className={cls}>
                            {inner}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Direct Community Reference Links (YouTube tnus98 / Wiki) */}
                {m.role === 'assistant' && m.suggestedLinks && m.suggestedLinks.length > 0 && (
                  <div className="flex max-w-[92%] flex-wrap items-center gap-1 pt-0.5">
                    <span className="inline-flex items-center gap-1 px-1 text-[9px] font-semibold text-[#7D8798]">
                      <Search className="h-2.5 w-2.5" />
                      Tra thêm:
                    </span>
                    {m.suggestedLinks.slice(0, 3).map((lnk, li) => (
                      <a
                        key={li}
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0D1018] px-2 py-0.5 text-[10px] font-medium text-[#98A2B3] transition hover:border-sky-400/50 hover:text-[#7DD3FC]"
                      >
                        {lnk.type === 'youtube' ? (
                          <Youtube className="h-3 w-3 shrink-0 text-red-400" />
                        ) : (
                          <Globe className="h-3 w-3 shrink-0 text-sky-400" />
                        )}
                        <span className="truncate">{lnk.sourceName}</span>
                      </a>
                    ))}
                  </div>
                )}

                {m.role === 'assistant' && (m.providerLabel || m.model) && (
                  <div className="flex items-center gap-1.5 px-1 text-[10px] text-[#7D8798]">
                    <span className="font-semibold text-[#F7D57E]">
                      {m.providerLabel?.replace(/^Google\s+/i, '')}
                    </span>
                    {m.model ? (
                      <span className="font-mono"> · {m.model}</span>
                    ) : null}
                    {m.usedWebSearch && (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                        Web Search
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-[#98A2B3]">
                <Loader2 className="h-4 w-4 animate-spin text-[#D4A843]" />
                <span>Đang hỏi {activePreset.label}...</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-[#E04038]/40 bg-[#E04038]/10 p-2.5 text-[11px] text-[#FF9B95]">
                {error}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input Area */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t border-[#242B3A] bg-[#141821] p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={hasKey ? 'Nhập câu hỏi KOF98...' : 'Nhập API key trước để chat...'}
              disabled={loading}
              className="flex-1 rounded-xl border border-[#242B3A] bg-[#0B0D12] px-3 py-2 text-xs text-[#F2F4F8] placeholder-[#647084] focus:border-[#D4A843] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim() || !hasKey}
              className="kof-btn-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={confirmClearChat}
        title="Xóa lịch sử hội thoại?"
        description="Toàn bộ tin nhắn trong khung chat Trợ lý AI hiện tại sẽ bị xóa."
        confirmLabel="Xóa hội thoại"
        tone="danger"
        onConfirm={() => {
          setMessages([]);
          setError('');
          setConfirmClearChat(false);
        }}
        onCancel={() => setConfirmClearChat(false)}
      />
    </>
  );
}
