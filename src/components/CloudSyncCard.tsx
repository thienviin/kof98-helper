import { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  RefreshCw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Unlink,
  UploadCloud,
  DownloadCloud,
} from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import { useAppStore } from '../store/useAppStore';
import {
  createNewCloudSyncKey,
  getCloudSyncState,
  linkWithSyncKey,
  manualSyncNow,
  refreshFirebaseConfigState,
  subscribeCloudSyncState,
  unlinkCloudSync,
  type CloudSyncState,
} from '../services/cloudSyncService';
import {
  getSavedRuntimeFirebaseConfig,
  parseFirebaseConfigInput,
  saveRuntimeFirebaseConfig,
} from '../services/firebaseConfig';

function maskSyncKey(key: string): string {
  const parts = key.split('-');
  if (parts.length === 5) {
    return `${parts[0]}-••••-••••-••••-${parts[4]}`;
  }
  return key.slice(0, 4) + '••••••••' + key.slice(-4);
}

export function CloudSyncCard() {
  const { showToast } = useAppStore();
  const [state, setState] = useState<CloudSyncState>(() => getCloudSyncState());
  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const [joinKey, setJoinKey] = useState('');
  const [joinMode, setJoinMode] = useState<'pull' | 'push'>('pull');

  const [showConfig, setShowConfig] = useState(false);
  const [configText, setConfigText] = useState(() => {
    const saved = getSavedRuntimeFirebaseConfig();
    return saved ? JSON.stringify(saved, null, 2) : '';
  });

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: 'danger' | 'primary';
    action: () => void;
  } | null>(null);

  useEffect(() => {
    return subscribeCloudSyncState(setState);
  }, []);

  const isConfigured = state.configSource !== 'none';
  const isLinked = Boolean(state.syncKey);
  const isSyncing = state.status === 'syncing' || state.status === 'connecting' || busy;

  const handleCopyKey = async () => {
    if (!state.syncKey) return;
    try {
      await navigator.clipboard.writeText(state.syncKey);
      setCopied(true);
      showToast('Đã copy Sync Key vào clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Không thể copy tự động — hãy bấm Hiện key và copy thủ công.', 'warning');
    }
  };

  const handleCreateKey = async () => {
    if (!isConfigured) {
      setShowConfig(true);
      showToast('Hãy dán cấu hình Firebase Firestore trước khi tạo Sync Key.', 'warning');
      return;
    }
    setBusy(true);
    try {
      await createNewCloudSyncKey();
      setShowKey(true);
      showToast('Đã tạo Sync Key mới và bật đồng bộ 2 chiều real-time!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo Sync Key.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const performLink = async () => {
    setBusy(true);
    try {
      const res = await linkWithSyncKey(joinKey, joinMode);
      setJoinKey('');
      showToast(
        res.pulled
          ? 'Đã tải dữ liệu từ Cloud và bật đồng bộ real-time!'
          : 'Đã đẩy dữ liệu máy này lên Cloud và bật đồng bộ real-time!',
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Liên kết thất bại.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const handleLinkClick = () => {
    if (!isConfigured) {
      setShowConfig(true);
      showToast('Hãy cấu hình Firebase Firestore trước khi liên kết.', 'warning');
      return;
    }
    if (!joinKey.trim()) {
      showToast('Vui lòng nhập Sync Key từ thiết bị cũ.', 'warning');
      return;
    }
    setConfirmState({
      title:
        joinMode === 'pull'
          ? 'Ghi đè dữ liệu máy này theo Cloud?'
          : 'Đẩy dữ liệu máy này ghi đè lên Cloud?',
      description:
        joinMode === 'pull'
          ? 'Toàn bộ tiến độ võ sĩ, đội hình, ghi chú và cấu hình Orochi Power trên máy này sẽ được thay bằng dữ liệu từ Sync Key trên Cloud.'
          : 'Dữ liệu hiện tại trên thiết bị này sẽ được đẩy lên Cloud cho Sync Key này và tự động cập nhật sang các thiết bị khác.',
      confirmLabel: joinMode === 'pull' ? 'Tải từ Cloud' : 'Đẩy lên Cloud',
      tone: joinMode === 'pull' ? 'danger' : 'primary',
      action: () => {
        setConfirmState(null);
        void performLink();
      },
    });
  };

  const handleManualSync = async () => {
    setBusy(true);
    try {
      const res = await manualSyncNow();
      showToast(
        res === 'pushed'
          ? 'Đã đẩy dữ liệu mới nhất lên Cloud!'
          : res === 'pulled'
            ? 'Đã cập nhật dữ liệu mới nhất từ Cloud!'
            : 'Dữ liệu đã đồng bộ hoàn toàn!',
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đồng bộ thủ công thất bại.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveFirebaseConfig = () => {
    try {
      const parsed = parseFirebaseConfigInput(configText);
      saveRuntimeFirebaseConfig(parsed);
      setConfigText(JSON.stringify(parsed, null, 2));
      refreshFirebaseConfigState();
      setShowConfig(false);
      showToast(`Đã lưu cấu hình Firebase (${parsed.projectId})!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cấu hình Firebase không hợp lệ.', 'warning');
    }
  };

  const handleClearFirebaseConfig = () => {
    saveRuntimeFirebaseConfig(null);
    setConfigText('');
    refreshFirebaseConfigState();
    showToast('Đã xóa cấu hình Firebase lưu cục bộ.', 'info');
  };

  return (
    <div className="kof-card relative overflow-hidden rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-sky-500/10 blur-3xl" />

      {/* Header + Live Status Pill */}
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 text-sm font-black text-[#FFE39A] sm:text-base">
            <Cloud className="h-4.5 w-4.5 text-[#55C7F2]" />
            Đồng bộ đa thiết bị Real-time (Sync Key)
          </h3>
          <p className="text-xs text-[#98A2B3]">
            Dùng chung 1 mã Sync Key trên điện thoại &amp; máy tính để tự động đồng bộ 2 chiều ngay lập tức
            (võ sĩ, đội hình, ghi chú, Sức mạnh Orochi).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusPill state={state} />
          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            className="kof-btn-surface inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-[#CBD5E1]"
          >
            <Settings2 className="h-3.5 w-3.5 text-[#D4A843]" />
            Firebase
          </button>
        </div>
      </div>

      {/* Security & Privacy Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] px-3 py-2 text-[11px] text-emerald-200/95">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <strong>An toàn:</strong> Mã Sync Key được băm SHA-256 trước khi lưu; mọi{' '}
          <strong>API key AI</strong> luôn bị loại trừ, không đẩy lên Cloud.
        </span>
        {state.lastSyncedAt && (
          <span className="tabular-nums text-[10px] text-[#98A2B3]">
            Cập nhật: {new Date(state.lastSyncedAt).toLocaleString('vi-VN')}
          </span>
        )}
      </div>

      {/* Error Banner */}
      {state.error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{state.error}</span>
        </div>
      )}

      {/* Unconfigured Helper Notice */}
      {!isConfigured && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-2">
          <div className="font-bold">Chưa có cấu hình Firebase Firestore</div>
          <p className="text-[11px] leading-relaxed text-amber-100/85">
            Để kích hoạt đồng bộ đa thiết bị miễn phí, hãy tạo Firebase Project → bật Firestore Database → dán{' '}
            <code className="rounded bg-black/35 px-1 py-0.5 text-[#FFE39A]">firebaseConfig</code> vào nút{' '}
            <strong>Firebase</strong> ở góc trên (hoặc điền file{' '}
            <code className="rounded bg-black/35 px-1 py-0.5 text-[#FFE39A]">.env</code>).
          </p>
        </div>
      )}

      {/* Main Sync Key Controls */}
      {isLinked && state.syncKey ? (
        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#0D1018]/90 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D4A843]">
              <KeyRound className="h-3.5 w-3.5" />
              Sync Key đang liên kết
            </span>
            {state.projectId && (
              <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-[#98A2B3]">
                Project: {state.projectId}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center justify-between rounded-xl border border-[#D4A843]/35 bg-[#07090F] px-3 py-2.5 font-mono text-xs font-bold tracking-wider text-[#FFE39A] sm:text-sm">
              <span className="truncate">
                {showKey ? state.syncKey : maskSyncKey(state.syncKey)}
              </span>
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Ẩn Sync Key' : 'Hiện Sync Key'}
                className="ml-2 shrink-0 text-[#98A2B3] transition hover:text-[#FFE39A]"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyKey}
              className="kof-chip kof-chip-active-gold inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Đã copy' : 'Copy Key'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                className="kof-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs disabled:opacity-55"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                Sync ngay
              </button>
              <button
                type="button"
                onClick={() =>
                  setConfirmState({
                    title: 'Ngắt liên kết Sync Key?',
                    description:
                      'Thiết bị này sẽ ngừng đồng bộ real-time với Cloud. Toàn bộ dữ liệu hiện có trên máy vẫn được giữ nguyên.',
                    confirmLabel: 'Ngắt liên kết',
                    tone: 'danger',
                    action: () => {
                      setConfirmState(null);
                      unlinkCloudSync();
                      showToast('Đã ngắt liên kết Sync Key trên thiết bị này.', 'info');
                    },
                  })
                }
                className="kof-btn-surface inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#FF8882] hover:border-red-500/40"
              >
                <Unlink className="h-3.5 w-3.5" />
                Ngắt liên kết
              </button>
            </div>
            {state.hasPendingPush && (
              <span className="text-[11px] font-semibold text-amber-300">
                • Có thay đổi đang chờ đẩy lên Cloud
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {/* Create New Sync Key */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#0D1018]/90 p-3.5">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#F4F0E8]">
                <KeyRound className="h-4 w-4 text-[#D4A843]" />
                Thiết bị chính (Tạo mới)
              </div>
              <p className="text-[11px] leading-relaxed text-[#98A2B3]">
                Tạo 1 mã Sync Key ngẫu nhiên duy nhất (16 ký tự) và đẩy toàn bộ dữ liệu hiện tại lên Cloud
                để dùng trên các thiết bị khác.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCreateKey}
              disabled={isSyncing}
              className="kof-btn-primary inline-flex w-fit items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-55"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              {busy ? 'Đang tạo...' : 'Tạo Sync Key mới'}
            </button>
          </div>

          {/* Link Existing Sync Key */}
          <div className="space-y-2.5 rounded-xl border border-white/[0.07] bg-[#0D1018]/90 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#F4F0E8]">
              <Link2 className="h-4 w-4 text-[#55C7F2]" />
              Liên kết thiết bị khác (Đã có Key)
            </div>
            <input
              type="text"
              value={joinKey}
              onChange={(e) => setJoinKey(e.target.value)}
              placeholder="Dán Sync Key: KOF-XXXX-XXXX-XXXX-XXXX"
              className="kof-input w-full font-mono text-xs uppercase tracking-wider"
            />
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => setJoinMode('pull')}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 font-bold transition ${
                  joinMode === 'pull'
                    ? 'border-[#55C7F2]/60 bg-[#2EA8D9]/15 text-[#7DD3FC]'
                    : 'border-white/[0.07] bg-[#090B11] text-[#98A2B3]'
                }`}
              >
                <DownloadCloud className="h-3.5 w-3.5" />
                Ghi đè theo Cloud
              </button>
              <button
                type="button"
                onClick={() => setJoinMode('push')}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 font-bold transition ${
                  joinMode === 'push'
                    ? 'border-[#D4A843]/60 bg-[#D4A843]/15 text-[#FFE39A]'
                    : 'border-white/[0.07] bg-[#090B11] text-[#98A2B3]'
                }`}
              >
                <UploadCloud className="h-3.5 w-3.5" />
                Đẩy máy này lên
              </button>
            </div>
            <button
              type="button"
              onClick={handleLinkClick}
              disabled={isSyncing || !joinKey.trim()}
              className="kof-btn-surface inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#FFE39A] disabled:opacity-45"
            >
              <Link2 className="h-3.5 w-3.5" />
              Kết nối &amp; Đồng bộ
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Firebase Config Drawer */}
      {showConfig && (
        <div className="space-y-2.5 rounded-xl border border-[#D4A843]/30 bg-[#0A0D14] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-black text-[#FFE39A]">
              Cấu hình Firebase Firestore (
              {state.configSource === 'env'
                ? 'Đang dùng .env'
                : state.configSource === 'local'
                  ? 'Đang dùng cấu hình cục bộ'
                  : 'Chưa cấu hình'}
              )
            </div>
            {state.configSource === 'local' && (
              <button
                type="button"
                onClick={handleClearFirebaseConfig}
                className="text-[11px] font-bold text-[#FF8882] hover:underline"
              >
                Xóa cấu hình cục bộ
              </button>
            )}
          </div>
          <p className="text-[11px] text-[#98A2B3]">
            Dán trực tiếp khối <code className="text-[#7DD3FC]">firebaseConfig</code> copy từ Firebase Console
            (hỗ trợ cả JSON lẫn object JS). Hoặc điền vào file <code className="text-[#7DD3FC]">.env</code> để mọi
            thiết bị tự nhận sẵn.
          </p>
          <textarea
            rows={5}
            value={configText}
            onChange={(e) => setConfigText(e.target.value)}
            placeholder={`{\n  "apiKey": "AIza...",\n  "authDomain": "your-app.firebaseapp.com",\n  "projectId": "your-app"\n}`}
            className="w-full rounded-xl border border-[#242B3A] bg-[#06080D] p-2.5 font-mono text-[11px] text-[#E2E8F0] focus:border-[#D4A843] focus:outline-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveFirebaseConfig}
              className="kof-btn-primary rounded-xl px-3.5 py-1.5 text-xs"
            >
              Lưu cấu hình Firebase
            </button>
            <button
              type="button"
              onClick={() => setShowConfig(false)}
              className="kof-btn-surface rounded-xl px-3 py-1.5 text-xs font-bold text-[#CBD5E1]"
            >
              Đóng
            </button>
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

function StatusPill({ state }: { state: CloudSyncState }) {
  if (state.status === 'synced') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
        </span>
        Đã đồng bộ
      </span>
    );
  }
  if (state.status === 'syncing' || state.status === 'connecting') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-300">
        <RefreshCw className="h-3 w-3 animate-spin" />
        Đang đồng bộ...
      </span>
    );
  }
  if (state.status === 'offline') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
        <CloudOff className="h-3 w-3" />
        Offline
      </span>
    );
  }
  if (state.status === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-red-400/40 bg-red-500/15 px-2.5 py-1 text-[11px] font-bold text-red-300">
        <ShieldAlert className="h-3 w-3" />
        Lỗi đồng bộ
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-bold text-[#98A2B3]">
      <Cloud className="h-3 w-3" />
      {state.status === 'unconfigured' ? 'Chưa cấu hình' : 'Chưa liên kết'}
    </span>
  );
}
