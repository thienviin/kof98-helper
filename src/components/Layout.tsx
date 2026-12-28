import { NavLink, Outlet } from 'react-router-dom';
import {
  Swords,
  Users,
  GitCompare,
  BookOpen,
  UserCheck,
  RefreshCw,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

const NAV_ITEMS = [
  { to: '/', label: 'Võ sĩ', icon: Swords },
  { to: '/team', label: 'Đội hình', icon: Users },
  { to: '/compare', label: 'So sánh', icon: GitCompare },
  { to: '/knowledge', label: 'Kiến thức', icon: BookOpen },
  { to: '/account', label: 'Tài khoản', icon: UserCheck },
];

export function Layout() {
  const { syncStatus, refreshFromNetwork, compareIds, toast, clearToast, manifest } =
    useAppStore();

  const isSyncing = syncStatus === 'checking' || syncStatus === 'updating';

  return (
    <div className="kof-hero-bg flex min-h-screen flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:border-r md:border-[#242B3A] md:bg-[#0E1118]/95 md:backdrop-blur md:sticky md:top-0 md:h-screen">
        <div className="flex items-center gap-3 border-b border-[#242B3A] px-5 py-5">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#D4A843]/60 bg-[#141821] shadow-lg">
            <img
              src="./logo.png"
              alt="KOF'98 Helper"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div className="text-sm font-black tracking-wide text-[#F7D57E]">KOF'98 Helper</div>
            <div className="text-[11px] text-[#98A2B3]">UM OL Companion</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  isActive
                    ? 'border border-[#D4A843]/40 bg-gradient-to-r from-[#D4A843]/20 to-[#E04038]/10 text-[#F7D57E] shadow-sm'
                    : 'border border-transparent text-[#98A2B3] hover:bg-[#161B26] hover:text-[#F2F4F8]'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4.5 w-4.5" />
                {label}
              </span>
              {to === '/compare' && compareIds.length > 0 && (
                <span className="rounded-full bg-[#E04038] px-1.5 py-0.5 text-[10px] font-black text-white">
                  {compareIds.length}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#242B3A] p-3">
          <div className="rounded-xl border border-[#242B3A] bg-[#141821] p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 font-medium text-[#CBD5E1]">
                {syncStatus === 'offline' ? (
                  <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                ) : syncStatus === 'error' ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-[#E04038]" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                )}
                {syncStatus === 'offline'
                  ? 'Offline'
                  : isSyncing
                    ? 'Đang kiểm tra...'
                    : 'Sẵn sàng offline'}
              </span>
              <button
                onClick={() => refreshFromNetwork(false)}
                disabled={isSyncing}
                title="Kiểm tra cập nhật từ web"
                className="rounded-lg border border-[#2A3347] p-1.5 text-[#98A2B3] transition hover:border-[#D4A843]/50 hover:text-[#F7D57E] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              </button>
            </div>
            {manifest && (
              <div className="mt-2 text-[10px] text-[#7D8798]">
                {manifest.counts.fighters} võ sĩ · {manifest.counts.strikers} viện trợ ·{' '}
                {manifest.counts.features} tính năng
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#242B3A] bg-[#0B0D12]/90 px-4 py-3 backdrop-blur-md md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-[#D4A843]/60 bg-[#141821]">
            <img
              src="./logo.png"
              alt="KOF'98 Helper"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div className="text-sm font-black tracking-wide text-[#F7D57E]">KOF'98 Helper</div>
          </div>
        </div>
        <button
          onClick={() => refreshFromNetwork(false)}
          disabled={isSyncing}
          className="flex items-center gap-1.5 rounded-lg border border-[#242B3A] bg-[#141821] px-2.5 py-1.5 text-[11px] font-semibold text-[#CBD5E1]"
        >
          {syncStatus === 'offline' ? (
            <WifiOff className="h-3.5 w-3.5 text-amber-400" />
          ) : (
            <RefreshCw className={`h-3.5 w-3.5 text-[#D4A843] ${isSyncing ? 'animate-spin' : ''}`} />
          )}
          <span>{syncStatus === 'offline' ? 'Offline' : 'Cập nhật'}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-3 pb-24 pt-4 sm:px-5 md:px-7 md:pb-10 md:pt-6">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-[#242B3A] bg-[#0E1118]/95 backdrop-blur-lg md:hidden">
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition ${
                  isActive ? 'text-[#F7D57E]' : 'text-[#7D8798]'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
              {to === '/compare' && compareIds.length > 0 && (
                <span className="absolute right-4 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E04038] px-1 text-[9px] font-black text-white">
                  {compareIds.length}
                </span>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 right-4 z-50 md:bottom-6 md:right-6">
          <div
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-2xl backdrop-blur-md ${
              toast.tone === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
                : toast.tone === 'warning'
                  ? 'border-amber-500/40 bg-amber-950/90 text-amber-200'
                  : 'border-[#D4A843]/40 bg-[#141821]/95 text-[#F7D57E]'
            }`}
          >
            <span>{toast.text}</span>
            <button onClick={clearToast} className="opacity-70 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
