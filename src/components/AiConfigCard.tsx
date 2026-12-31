import { useState } from 'react';
import {
  Bot,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  Zap,
  Globe,
} from 'lucide-react';
import {
  AI_PROVIDERS,
  FALLBACK_CORE_PROVIDERS,
  getProviderPreset,
  loadAiConfig,
  saveAiConfig,
  type AiConfig,
  type AiProviderId,
} from '../services/aiService';
import { useAppStore } from '../store/useAppStore';
import { ConfirmDialog } from './ConfirmDialog';
import { AiKnowledgeManager } from './AiKnowledgeManager';

const ORDER_PRESETS: { label: string; order: AiProviderId[] }[] = [
  { label: 'Gemini → Groq → OpenRouter', order: ['gemini', 'groq', 'openrouter'] },
  { label: 'Gemini → OpenRouter → Groq', order: ['gemini', 'openrouter', 'groq'] },
  { label: 'Groq → Gemini → OpenRouter', order: ['groq', 'gemini', 'openrouter'] },
  { label: 'OpenRouter → Groq → Gemini', order: ['openrouter', 'groq', 'gemini'] },
];

export function AiConfigCard() {
  const { showToast } = useAppStore();
  const [config, setConfig] = useState<AiConfig>(() => loadAiConfig());
  const [showKey, setShowKey] = useState(false);
  const [confirmClearKey, setConfirmClearKey] = useState(false);

  const activeId = config.activeProvider;
  const preset = getProviderPreset(activeId);
  const current = config.providers[activeId];
  const hasKey = Boolean(current.apiKey.trim());

  const persist = (next: AiConfig) => {
    setConfig(next);
    saveAiConfig(next);
  };

  const handleProviderChange = (nextId: AiProviderId) => {
    setShowKey(false);
    persist({ ...config, activeProvider: nextId });
  };

  const updateCurrent = (patch: Partial<typeof current>) => {
    persist({
      ...config,
      providers: {
        ...config.providers,
        [activeId]: { ...current, ...patch },
      },
    });
  };

  const handleClearKey = () => {
    setConfirmClearKey(true);
  };

  const coreReadyCount = FALLBACK_CORE_PROVIDERS.filter((id) =>
    Boolean(config.providers[id]?.apiKey?.trim())
  ).length;

  const currentOrderKey = config.fallbackOrder.slice(0, 3).join(',');

  return (
    <div id="ai-config" className="kof-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-black text-[#FFE39A]">
            <Bot className="h-4.5 w-4.5 text-[#FF7B74]" />
            Cấu hình Trợ lý AI (Gemini chính + Dự phòng 429)
          </h3>
          <p className="mt-0.5 text-xs text-[#98A2B3]">
            Mặc định dùng <strong className="text-[#F7D57E]">Gemini (gemini-3.5-flash-lite)</strong>; mọi API key lưu riêng trong <code className="text-[#7DD3FC]">localStorage</code> thiết bị này, không đẩy lên GitHub.
          </p>
        </div>
        <span
          className={`tabular-nums inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
            hasKey
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
              : 'border-amber-400/40 bg-amber-500/10 text-amber-300'
          }`}
        >
          {hasKey ? (
            <>
              <CheckCircle2 className="h-3 w-3" /> {coreReadyCount}/3 key sẵn sàng
            </>
          ) : (
            <>
              <ShieldAlert className="h-3 w-3" /> Chưa có key
            </>
          )}
        </span>
      </div>

      {/* Quick switch pills for Gemini / Groq / OpenRouter */}
      <div className="grid grid-cols-3 gap-2">
        {FALLBACK_CORE_PROVIDERS.map((id) => {
          const p = getProviderPreset(id);
          const ready = Boolean(config.providers[id]?.apiKey?.trim());
          const selected = activeId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleProviderChange(id)}
              className={`kof-chip flex flex-col items-start rounded-xl px-3 py-2 text-left ${
                selected ? 'kof-chip-active-gold' : 'text-[#CBD5E1]'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1 text-xs font-bold">
                <span className="truncate">{p.id === 'gemini' ? 'Gemini' : p.label}</span>
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    ready ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]' : 'bg-white/20'
                  }`}
                />
              </div>
              <span className="mt-0.5 text-[10px] opacity-75">
                {ready ? 'Đã có key' : 'Chưa nhập key'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Auto-Fallback 429 Toggle & Priority Order */}
      <div className="rounded-xl border border-white/[0.08] bg-[#0B0E16]/80 p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#F4F0E8]">
              <Zap className="h-3.5 w-3.5 text-[#F7D57E]" />
              Tự động chuyển sang AI dự phòng khi gặp lỗi 429 (quá hạn mức)
            </div>
            <p className="text-[11px] text-[#7D8798]">
              Nếu provider đang gọi chạm giới hạn 429, app tự gửi lại câu hỏi sang provider kế tiếp có sẵn API key.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.autoFallbackOn429}
            onClick={() => persist({ ...config, autoFallbackOn429: !config.autoFallbackOn429 })}
            className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
              config.autoFallbackOn429
                ? 'border-[#F3CD6E]/70 bg-gradient-to-r from-[#D4A843] to-[#E04038]'
                : 'border-white/15 bg-[#1C2230]'
            }`}
          >
            <span
              className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                config.autoFallbackOn429 ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {config.autoFallbackOn429 && (
          <div className="space-y-2 border-t border-white/[0.06] pt-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#98A2B3]">
                Thứ tự ưu tiên dự phòng:
              </span>
              <select
                value={
                  ORDER_PRESETS.some((p) => p.order.join(',') === currentOrderKey)
                    ? currentOrderKey
                    : ORDER_PRESETS[0].order.join(',')
                }
                onChange={(e) => {
                  const chosen = ORDER_PRESETS.find((p) => p.order.join(',') === e.target.value);
                  if (chosen) {
                    persist({ ...config, fallbackOrder: chosen.order });
                  }
                }}
                className="kof-input rounded-lg px-2.5 py-1 text-[11px] font-bold text-[#FFE39A]"
              >
                {ORDER_PRESETS.map((p) => (
                  <option key={p.label} value={p.order.join(',')} className="bg-[#11141C]">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              {config.fallbackOrder.slice(0, 3).map((id, idx) => {
                const p = getProviderPreset(id);
                const ready = Boolean(config.providers[id]?.apiKey?.trim());
                return (
                  <span key={id} className="inline-flex items-center gap-1.5">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-bold ${
                        ready
                          ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300'
                          : 'border-white/10 bg-white/[0.04] text-[#7D8798]'
                      }`}
                    >
                      {idx + 1}. {p.id === 'gemini' ? 'Gemini' : p.label}
                    </span>
                    {idx < 2 && <ArrowRight className="h-3 w-3 text-[#647084]" />}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Web Search Grounding (Gemini) Toggle */}
      <div className="rounded-xl border border-white/[0.08] bg-[#0B0E16]/80 p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#F4F0E8]">
              <Globe className="h-3.5 w-3.5 text-sky-400" />
              Bật Google Search Grounding (khi dùng Gemini)
            </div>
            <p className="text-[11px] text-[#7D8798]">
              Cho phép Gemini tra thêm nguồn cộng đồng uy tín (tnus98, 98qvtw, kofjav) khi dữ liệu nội bộ chưa có. Với OpenRouter/Groq không có web search trực tiếp, app tự đính kèm link tra nhanh YouTube/Wiki bên dưới câu trả lời.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.enableWebSearch}
            onClick={() => persist({ ...config, enableWebSearch: !config.enableWebSearch })}
            className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
              config.enableWebSearch
                ? 'border-sky-400/70 bg-gradient-to-r from-[#2EA8D9] to-[#6366F1]'
                : 'border-white/15 bg-[#1C2230]'
            }`}
          >
            <span
              className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                config.enableWebSearch ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Verified RAG Knowledge Base & Trusted Sources Manager */}
      <AiKnowledgeManager />

      {/* Detailed editor for selected provider */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-[#CBD5E1]">Chỉnh cấu hình cho</span>
          <select
            value={activeId}
            onChange={(e) => handleProviderChange(e.target.value as AiProviderId)}
            className="kof-input w-full rounded-xl px-3 py-2 text-xs font-bold text-[#F4F0E8]"
          >
            {AI_PROVIDERS.map((p) => {
              const saved = Boolean(config.providers[p.id]?.apiKey?.trim());
              return (
                <option key={p.id} value={p.id} className="bg-[#11141C]">
                  {p.label} {saved ? '✓' : ''}
                </option>
              );
            })}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-[#CBD5E1]">Model ({preset.label})</span>
          <input
            type="text"
            list={`ai-models-${activeId}`}
            value={current.model}
            onChange={(e) => updateCurrent({ model: e.target.value })}
            placeholder={preset.defaultModel || 'Nhập tên model...'}
            className="kof-input w-full rounded-xl px-3 py-2 font-mono text-xs text-[#F4F0E8]"
          />
          {preset.suggestedModels.length > 0 && (
            <datalist id={`ai-models-${activeId}`}>
              {preset.suggestedModels.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          )}
        </label>
      </div>

      {preset.suggestedModels.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold text-[#7D8798]">
            {activeId === 'openrouter' ? 'Model :free gợi ý:' : 'Model gợi ý:'}
          </span>
          {preset.suggestedModels.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => updateCurrent({ model: m })}
              className={`kof-chip rounded-lg px-2 py-0.5 font-mono text-[10px] ${
                current.model === m ? 'kof-chip-active-gold' : 'text-[#98A2B3]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      )}

      {preset.requiresBaseUrl && (
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-[#CBD5E1]">
            Base URL (chuẩn OpenAI-compatible)
          </span>
          <input
            type="url"
            value={current.baseUrl || ''}
            onChange={(e) => updateCurrent({ baseUrl: e.target.value })}
            placeholder="https://api.example.com/v1"
            className="kof-input w-full rounded-xl px-3 py-2 font-mono text-xs text-[#F4F0E8]"
          />
        </label>
      )}

      {/* API Key Input */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
          <span className="font-semibold text-[#CBD5E1]">API Key ({preset.label})</span>
          <span className="text-[10px] text-[#7D8798]">{preset.keyHint}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type={showKey ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              value={current.apiKey}
              onChange={(e) => updateCurrent({ apiKey: e.target.value })}
              placeholder={preset.keyPlaceholder}
              className="kof-input w-full rounded-xl py-2 pl-3 pr-10 font-mono text-xs text-[#F4F0E8]"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              title={showKey ? 'Ẩn key' : 'Hiện key'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7D8798] transition hover:text-[#FFE39A]"
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <button
            type="button"
            onClick={handleClearKey}
            disabled={!current.apiKey}
            title="Xóa key của nhà cung cấp này"
            className="kof-btn-surface flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-[#98A2B3] hover:text-[#FF8B85] disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Xóa
          </button>
        </div>
      </div>

      <p className="rounded-xl border border-white/[0.06] bg-[#0B0D14] px-3 py-2 text-[11px] text-[#98A2B3]">
        An toàn cho GitHub Pages Public: API Key <strong className="text-[#E2E8F0]">không</strong> nằm trong mã nguồn hay file backup JSON — chỉ lưu trên thiết bị này và gọi trực tiếp tới endpoint của nhà cung cấp bạn chọn.
      </p>

      <ConfirmDialog
        open={confirmClearKey}
        title={`Xóa API Key (${preset.label})?`}
        description="API key này sẽ bị xóa khỏi localStorage trên trình duyệt hiện tại."
        confirmLabel="Xóa key"
        tone="danger"
        onConfirm={() => {
          setConfirmClearKey(false);
          updateCurrent({ apiKey: '' });
          showToast(`Đã xóa API Key của ${preset.label}.`, 'info');
        }}
        onCancel={() => setConfirmClearKey(false)}
      />
    </div>
  );
}
