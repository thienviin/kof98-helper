import { NavLink, Outlet } from 'react-router-dom';
import {
  Swords,
  Users,
  GitCompare,
  BookOpen,
  CalendarDays,
  UserCheck,
  RefreshCw,
  WifiOff,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { AiChatDrawer } from './AiChatDrawer';

const NAV_ITEMS = [
  { to: '/', label: 'Võ sĩ', icon: Swords },
  { to: '/team', label: 'Đội hình', icon: Users },
  { to: '/compare', label: 'So sánh', icon: GitCompare },
  { to: '/knowledge', label: 'Kiến thức', icon: BookOpen },
  { to: '/events', label: 'Sự kiện', icon: CalendarDays },
  { to: '/account', label: 'Tài khoản', icon: UserCheck },
];

export function Layout() {
  const { syncStatus, refreshFromNetwork, compareIds, toast, clearToast, manifest } =
    useAppStore();

  const isSyncing = syncStatus === 'checking' || syncStatus === 'updating';

  return (
    <div className="kof-hero-bg flex min-h-screen flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-white/[0.065] md:bg-[#0B0D14]/92 md:backdrop-blur-xl">
        {/* Brand Block */}
        <div className="flex items-center gap-3 border-b border-white/[0.065] px-5 py-5">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#D4A843]/55 bg-[#141821] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_0_20px_-6px_rgba(212,168,67,0.45)]">
            <img
              src="./logo.png"
              alt="KOF'98 Helper"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div className="bg-gradient-to-r from-[#FFE39A] to-[#D4A843] bg-clip-text text-[15px] font-black tracking-tight text-transparent">
              KOF'98 Helper
            </div>
            <div className="text-[11px] font-medium text-[#7D8798]">UM OL Companion</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5 px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'kof-nav-active'
                    : 'border border-transparent text-[#98A2B3] hover:border-white/[0.06] hover:bg-white/[0.04] hover:text-[#F4F0E8] active:scale-[0.97]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4.5 w-4.5 transition ${
                        isActive ? 'text-[#FFE39A]' : 'text-[#7D8798] group-hover:text-[#F4F0E8]'
                      }`}
                    />
                    {label}
                  </span>
                  {to === '/compare' && compareIds.length > 0 && (
                    <span className="tabular-nums rounded-full bg-gradient-to-r from-[#E04038] to-[#F05A3E] px-1.5 py-0.5 text-[10px] font-black text-white shadow-[0_0_10px_rgba(224,64,56,0.55)]">
                      {compareIds.length}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom Offline Status Card */}
        <div className="border-t border-white/[0.065] p-3">
          <div className="rounded-2xl border border-white/[0.075] bg-gradient-to-b from-[#151924] to-[#0E111A] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-semibold text-[#E2E8F0]">
                {syncStatus === 'offline' ? (
                  <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                ) : syncStatus === 'error' ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-[#FF7B74]" />
                ) : (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
                  </span>
                )}
                {syncStatus === 'offline'
                  ? 'Đang offline'
                  : isSyncing
                    ? 'Đang kiểm tra...'
                    : 'Sẵn sàng offline'}
              </span>
              <button
                onClick={() => refreshFromNetwork(false)}
                disabled={isSyncing}
                title="Kiểm tra cập nhật từ web"
                className="kof-btn-surface rounded-lg p-1.5 text-[#98A2B3] hover:text-[#FFE39A] disabled:opacity-45"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-[#F7D57E]' : ''}`} />
              </button>
            </div>
            {manifest && (
              <div className="tabular-nums mt-2.5 flex items-center justify-between border-t border-white/[0.06] pt-2 text-[10px] text-[#7D8798]">
                <span>{manifest.counts.fighters} võ sĩ</span>
                <span>·</span>
                <span>{manifest.counts.strikers} viện trợ</span>
                <span>·</span>
                <span>{manifest.counts.features} tính năng</span>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.07] bg-[#0B0D14]/90 px-4 py-3 backdrop-blur-xl md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-[#D4A843]/55 bg-[#141821] shadow-[0_0_14px_-4px_rgba(212,168,67,0.5)]">
            <img
              src="./logo.png"
              alt="KOF'98 Helper"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="bg-gradient-to-r from-[#FFE39A] to-[#D4A843] bg-clip-text text-sm font-black tracking-tight text-transparent">
            KOF'98 Helper
          </div>
        </div>
        <button
          onClick={() => refreshFromNetwork(false)}
          disabled={isSyncing}
          className="kof-btn-surface flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-[#E2E8F0]"
        >
          {syncStatus === 'offline' ? (
            <WifiOff className="h-3.5 w-3.5 text-amber-400" />
          ) : (
            <RefreshCw className={`h-3.5 w-3.5 text-[#F7D57E] ${isSyncing ? 'animate-spin' : ''}`} />
          )}
          <span>{syncStatus === 'offline' ? 'Offline' : 'Cập nhật'}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-3 pb-24 pt-4 sm:px-5 md:px-7 md:pb-10 md:pt-6">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.08] bg-[#0B0D14]/94 backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-6">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition active:scale-95 ${
                  isActive ? 'text-[#FFE39A]' : 'text-[#7D8798]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute top-0 h-0.5 w-8 rounded-full bg-gradient-to-r from-[#FFE18D] to-[#E04038] shadow-[0_0_10px_rgba(247,213,126,0.85)]" />
                  )}
                  <Icon className="h-5 w-5" />
                  <span>{label}</span>
                  {to === '/compare' && compareIds.length > 0 && (
                    <span className="tabular-nums absolute right-4 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E04038] px-1 text-[9px] font-black text-white shadow-[0_0_8px_rgba(224,64,56,0.75)]">
                      {compareIds.length}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Floating AI Assistant Chat */}
      <AiChatDrawer />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-4 z-50 md:bottom-6 md:left-[17rem]">
          <div
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-2xl backdrop-blur-xl ${
              toast.tone === 'success'
                ? 'border-emerald-400/40 bg-emerald-950/92 text-emerald-200 shadow-[inset_0_1px_0_rgba(167,243,208,0.18)]'
                : toast.tone === 'warning'
                  ? 'border-amber-400/40 bg-amber-950/92 text-amber-200 shadow-[inset_0_1px_0_rgba(253,230,138,0.18)]'
                  : 'border-[#D4A843]/45 bg-[#141821]/95 text-[#FFE39A] shadow-[inset_0_1px_0_rgba(255,236,186,0.18)]'
            }`}
          >
            <span>{toast.text}</span>
            <button onClick={clearToast} className="opacity-70 transition hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
