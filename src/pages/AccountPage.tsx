import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserCheck,
  RefreshCw,
  Download,
  Upload,
  CheckCircle2,
  WifiOff,
  Star,
  ShieldCheck,
  Target,
  Flame,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { FighterAvatar } from '../components/FighterAvatar';
import { AiConfigCard } from '../components/AiConfigCard';
import { CloudSyncCard } from '../components/CloudSyncCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { RARITY_META, ROLE_META, APTITUDE_SHORT, type AppBackup, type Rarity } from '../types';

export function AccountPage() {
  const {
    fighters,
    userRoster,
    upsertFighterState,
    savedTeams,
    manifest,
    syncStatus,
    syncMessage,
    lastCheckedAt,
    refreshFromNetwork,
    exportBackup,
    importBackup,
    showToast,
  } = useAppStore();

  const fileRef = useRef<HTMLInputElement>(null);
  const [filterStatus, setFilterStatus] = useState<'all_tracked' | 'owned' | 'building' | 'target'>('all_tracked');
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: 'danger' | 'primary';
    action: () => void;
  } | null>(null);

  const stats = useMemo(() => {
    const ownedIds = new Set(
      Object.values(userRoster)
        .filter((r) => r.owned)
        .map((r) => r.fighterId)
    );
    const byRarity: Record<Rarity, { total: number; owned: number }> = {
      LR: { total: 0, owned: 0 },
      UR: { total: 0, owned: 0 },
      SR: { total: 0, owned: 0 },
      R: { total: 0, owned: 0 },
      N: { total: 0, owned: 0 },
    };
    for (const f of fighters) {
      byRarity[f.rarity].total++;
      if (ownedIds.has(f.id)) byRarity[f.rarity].owned++;
    }
    const entries = Object.values(userRoster);
    return {
      totalOwned: ownedIds.size,
      totalFighters: fighters.length,
      building: entries.filter((e) => e.status === 'building').length,
      target: entries.filter((e) => e.status === 'target').length,
      weaponMax: entries.filter((e) => e.owned && e.weaponMax).length,
      sixGates: entries.filter((e) => e.owned && e.gates >= 6).length,
      byRarity,
    };
  }, [fighters, userRoster]);

  const trackedList = useMemo(() => {
    return fighters
      .map((f) => ({ f, st: userRoster[f.id] }))
      .filter(({ st }) => {
        if (!st) return false;
        if (filterStatus === 'owned') return st.owned;
        if (filterStatus === 'building') return st.status === 'building';
        if (filterStatus === 'target') return st.status === 'target';
        return st.owned || st.status !== 'none' || st.favorite || Boolean(st.serverDiffNote);
      });
  }, [fighters, userRoster, filterStatus]);

  const handleExport = () => {
    const data = exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kof98-helper-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất file sao lưu JSON!', 'success');
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppBackup;
      if (!parsed || parsed.app !== 'kof98-companion') {
        throw new Error("File backup không đúng định dạng KOF'98 Helper.");
      }
      setConfirmState({
        title: 'Khôi phục từ file backup?',
        description: `Ghi đè toàn bộ dữ liệu hiện tại bằng ${parsed.userRoster?.length || 0} võ sĩ và ${parsed.savedTeams?.length || 0} đội hình từ file "${file.name}".`,
        confirmLabel: 'Khôi phục ngay',
        tone: 'danger',
        action: () => {
          setConfirmState(null);
          void importBackup(parsed).catch((err) =>
            showToast(err instanceof Error ? err.message : 'Lỗi khôi phục.', 'warning')
          );
        },
      });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không đọc được file sao lưu.',
        'warning'
      );
    }
  };

  const isSyncing = syncStatus === 'checking' || syncStatus === 'updating';

  return (
    <div className="space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-[#F7D57E]">
          <UserCheck className="h-6 w-6 text-[#E04038]" />
          Tài khoản &amp; Đồng bộ
        </h1>
        <p className="mt-1 text-xs text-[#98A2B3]">
          Theo dõi tiến độ nuôi võ sĩ, sao lưu dữ liệu cá nhân và kiểm tra cập nhật tự động từ 98qvtw.com.
        </p>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Đã sở hữu"
          value={`${stats.totalOwned} / ${stats.totalFighters}`}
          icon={CheckCircle2}
          accent="text-emerald-400"
        />
        <MetricCard
          label="Đang nuôi chủ lực"
          value={`${stats.building}`}
          icon={Flame}
          accent="text-[#F7D57E]"
        />
        <MetricCard
          label="Vũ khí MAX"
          value={`${stats.weaponMax}`}
          icon={ShieldCheck}
          accent="text-[#55C7F2]"
        />
        <MetricCard
          label="Mục tiêu chiêu mộ"
          value={`${stats.target}`}
          icon={Target}
          accent="text-[#FF785A]"
        />
      </div>

      {/* Rarity Progress */}
      <div className="kof-card grid grid-cols-2 gap-4 rounded-2xl p-4 sm:grid-cols-3 lg:grid-cols-5">
        {(['LR', 'UR', 'SR', 'R', 'N'] as const).map((r) => {
          const item = stats.byRarity[r];
          const pct = item.total ? Math.round((item.owned / item.total) * 100) : 0;
          return (
            <div key={r} className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className={`rounded px-2 py-0.5 text-[10px] ${RARITY_META[r].badge}`}>
                  {APTITUDE_SHORT[r]}
                </span>
                <span className="tabular-nums font-bold text-[#CBD5E1]">
                  {item.owned}/{item.total} ({pct}%)
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#0E1118]">
                <div
                  className={`h-full rounded-full transition-all ${
                    r === 'LR'
                      ? 'bg-gradient-to-r from-[#D4A843] to-[#E04038]'
                      : r === 'UR'
                        ? 'bg-gradient-to-r from-[#A855F7] to-[#F59E0B]'
                        : r === 'SR'
                          ? 'bg-gradient-to-r from-[#38BDF8] to-[#6366F1]'
                          : r === 'R'
                            ? 'bg-gradient-to-r from-[#10B981] to-[#0D9488]'
                            : 'bg-gradient-to-r from-[#64748B] to-[#475569]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Real-time Multi-Device Sync via Sync Key */}
      <CloudSyncCard />

      {/* Sync & Backup Panels */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="kof-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#F7D57E]">Đồng bộ Dữ liệu (Tự động)</h3>
            {syncStatus === 'offline' ? (
              <span className="flex items-center gap-1 text-[11px] font-bold text-amber-400">
                <WifiOff className="h-3.5 w-3.5" /> Offline
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> Online Ready
              </span>
            )}
          </div>
          <div className="space-y-1 text-xs text-[#CBD5E1]">
            <div>
              Phiên bản dữ liệu:{' '}
              <span className="font-mono text-[#F7D57E]">
                {manifest ? new Date(manifest.version).toLocaleString('vi-VN') : 'Chưa tải'}
              </span>
            </div>
            <div>
              Kiểm tra gần nhất:{' '}
              <span className="text-[#98A2B3]">
                {lastCheckedAt ? new Date(lastCheckedAt).toLocaleString('vi-VN') : '—'}
              </span>
            </div>
            {syncMessage && <div className="text-[11px] text-[#98A2B3]">{syncMessage}</div>}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => refreshFromNetwork(false)}
              disabled={isSyncing}
              className="kof-btn-primary flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              Kiểm tra cập nhật
            </button>
            <button
              onClick={() =>
                setConfirmState({
                  title: 'Tải lại toàn bộ cache?',
                  description: 'Tải lại toàn bộ dữ liệu võ sĩ, viện trợ, tính năng từ máy chủ (dữ liệu cá nhân của bạn vẫn được giữ nguyên).',
                  confirmLabel: 'Tải lại',
                  tone: 'primary',
                  action: () => {
                    setConfirmState(null);
                    void refreshFromNetwork(true);
                  },
                })
              }
              disabled={isSyncing}
              className="kof-btn-surface rounded-xl px-3.5 py-2 text-xs font-bold text-[#E2E8F0] disabled:opacity-60"
            >
              Tải lại toàn bộ cache
            </button>
          </div>
        </div>

        <div className="kof-card rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-black text-[#F7D57E]">Sao lưu &amp; Khôi phục Cá nhân</h3>
          <p className="text-xs text-[#98A2B3]">
            Bao gồm toàn bộ {Object.keys(userRoster).length} mục tiến độ võ sĩ, {savedTeams.length}{' '}
            đội hình đã lưu và các ghi chú riêng theo server của bạn.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={handleExport}
              className="kof-chip kof-chip-active-gold flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất file backup JSON
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="kof-btn-surface flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#E2E8F0]"
            >
              <Upload className="h-3.5 w-3.5" />
              Khôi phục từ JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportFile(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      {/* Multi-Provider AI Assistant Config */}
      <AiConfigCard />

      {/* Tracked Fighters Quick Editor */}
      <div className="kof-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[#F7D57E]">
            Danh sách Võ sĩ đang theo dõi ({trackedList.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all_tracked', 'Tất cả'],
                ['owned', 'Đã sở hữu'],
                ['building', 'Đang nuôi'],
                ['target', 'Mục tiêu'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => setFilterStatus(k)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                  filterStatus === k
                    ? 'border-[#D4A843]/60 bg-[#D4A843]/20 text-[#F7D57E]'
                    : 'border-[#242B3A] bg-[#0E1118] text-[#98A2B3]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {trackedList.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#7D8798]">
            Chưa có võ sĩ nào được đánh dấu. Hãy mở trang{' '}
            <Link to="/" className="font-bold text-[#F7D57E] underline">
              Võ sĩ
            </Link>{' '}
            để đánh dấu sở hữu hoặc mục tiêu chiêu mộ.
          </div>
        ) : (
          <div className="space-y-2">
            {trackedList.map(({ f, st }) => (
              <div
                key={f.id}
                className="flex flex-col gap-3 rounded-xl border border-[#202634] bg-[#0E1118] p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <Link to={`/fighter/${encodeURIComponent(f.id)}`} className="flex items-center gap-3">
                  <FighterAvatar
                    name={f.nameVi}
                    imageUrl={f.imageUrl}
                    rarity={f.rarity}
                    role={f.role}
                    size="sm"
                  />
                  <div>
                    <div className="text-sm font-bold text-[#F2F4F8] hover:text-[#F7D57E]">
                      {f.nameVi}
                    </div>
                    <div className="text-[11px] text-[#98A2B3]">
                      {APTITUDE_SHORT[f.rarity]} · {ROLE_META[f.role].label}
                      {st.serverDiffNote ? ' · Có ghi chú riêng' : ''}
                    </div>
                  </div>
                </Link>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <label className="flex items-center gap-1 rounded-lg border border-[#242B3A] bg-[#141821] px-2 py-1">
                    <Star className="h-3 w-3 fill-[#D4A843] text-[#D4A843]" />
                    <select
                      value={st.stars}
                      onChange={(e) =>
                        upsertFighterState(f.id, { stars: Number(e.target.value) })
                      }
                      className="bg-transparent font-bold text-[#F2F4F8] focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                        <option key={n} value={n} className="bg-[#141821]">
                          {n}★
                        </option>
                      ))}
                    </select>
                  </label>

                  <select
                    value={st.gates}
                    onChange={(e) => upsertFighterState(f.id, { gates: Number(e.target.value) })}
                    className="rounded-lg border border-[#242B3A] bg-[#141821] px-2 py-1 font-bold text-[#7DD3FC]"
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        {n === 0 ? 'Chưa mở môn' : `Môn ${n}`}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => upsertFighterState(f.id, { weaponMax: !st.weaponMax })}
                    className={`rounded-lg border px-2.5 py-1 font-bold ${
                      st.weaponMax
                        ? 'border-[#D4A843]/60 bg-[#D4A843]/20 text-[#F7D57E]'
                        : 'border-[#242B3A] bg-[#141821] text-[#7D8798]'
                    }`}
                  >
                    VK MAX
                  </button>

                  <select
                    value={st.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as typeof st.status;
                      if (nextStatus === 'none' && (st.owned || st.status !== 'none')) {
                        setConfirmState({
                          title: `Bỏ theo dõi ${f.nameVi}?`,
                          description: 'Trạng thái sở hữu của võ sĩ này sẽ chuyển về Chưa có.',
                          confirmLabel: 'Bỏ theo dõi',
                          tone: 'danger',
                          action: () => {
                            setConfirmState(null);
                            void upsertFighterState(f.id, { status: 'none', owned: false });
                          },
                        });
                        return;
                      }
                      void upsertFighterState(f.id, {
                        status: nextStatus,
                        owned: nextStatus === 'owned' || nextStatus === 'building',
                      });
                    }}
                    className="rounded-lg border border-[#242B3A] bg-[#141821] px-2 py-1 font-semibold text-[#CBD5E1]"
                  >
                    <option value="none">Bỏ theo dõi</option>
                    <option value="target">Mục tiêu</option>
                    <option value="owned">Đã có</option>
                    <option value="building">Đang nuôi</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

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

function MetricCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}) {
  return (
    <div className="kof-card rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#98A2B3]">{label}</span>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <div className="mt-2 text-2xl font-black text-[#F2F4F8]">{value}</div>
    </div>
  );
}
