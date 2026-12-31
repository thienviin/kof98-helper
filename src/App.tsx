import { useEffect } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { useAppStore } from './store/useAppStore';
import { Layout } from './components/Layout';
import { FightersPage } from './pages/FightersPage';
import { FighterDetailPage } from './pages/FighterDetailPage';
import { TeamBuilderPage } from './pages/TeamBuilderPage';
import { ComparePage } from './pages/ComparePage';
import { KnowledgePage } from './pages/KnowledgePage';
import { FeatureDetailPage } from './pages/FeatureDetailPage';
import { AccountPage } from './pages/AccountPage';
import { EventsPage } from './pages/EventsPage';

export default function App() {
  const { ready, init } = useAppStore();

  useEffect(() => {
    init();
  }, [init]);

  if (!ready) {
    return (
      <div className="kof-hero-bg flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <div className="h-20 w-20 overflow-hidden rounded-2xl border-2 border-[#D4A843]/70 bg-[#141821] shadow-2xl">
          <img
            src="./logo.png"
            alt="KOF'98 Helper"
            className="h-full w-full object-cover"
          />
        </div>
        <h1 className="mt-4 text-xl font-black tracking-wide text-[#F7D57E]">
          KOF'98 Helper
        </h1>
        <p className="mt-1.5 text-xs text-[#98A2B3]">
          Đang tải dữ liệu võ sĩ &amp; tính năng offline...
        </p>
        <div className="mt-4 h-1 w-40 overflow-hidden rounded-full bg-[#1C2230]">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-[#D4A843] to-[#E04038]" />
        </div>
      </div>
    );
  }

  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<FightersPage />} />
          <Route path="/fighter/:id" element={<FighterDetailPage />} />
          <Route path="/team" element={<TeamBuilderPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/knowledge" element={<KnowledgePage />} />
          <Route path="/feature/:id" element={<FeatureDetailPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/account" element={<AccountPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
