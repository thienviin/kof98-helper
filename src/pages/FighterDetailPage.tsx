import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  GitCompare,
  Check,
  ExternalLink,
  Shield,
  Sparkles,
  BookMarked,
  Flame,
  NotebookPen,
  Star,
} from 'lucide-react';
import { createDefaultRosterEntry, useAppStore } from '../store/useAppStore';
import { FighterAvatar } from '../components/FighterAvatar';
import { RARITY_META, ROLE_META } from '../types';

type Tab = 'skills' | 'fates' | 'backsoul' | 'intro' | 'personal';

export function FighterDetailPage() {
  const { id } = useParams<{ id: string }>();
  const decodedId = id ? decodeURIComponent(id) : '';
  const { fighters, userRoster, upsertFighterState, compareIds, toggleCompare, showToast } =
    useAppStore();

  const fighter = fighters.find((f) => f.id === decodedId);
  const state = fighter ? userRoster[fighter.id] ?? createDefaultRosterEntry(fighter.id) : null;

  const [tab, setTab] = useState<Tab>('skills');
  const [noteDraft, setNoteDraft] = useState('');

  useEffect(() => {
    setNoteDraft(state?.serverDiffNote || '');
  }, [fighter?.id, state?.serverDiffNote]);

  if (!fighter || !state) {
    return (
      <div className="kof-card rounded-2xl p-10 text-center">
        <p className="text-sm text-[#98A2B3]">Không tìm thấy thông tin võ sĩ.</p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#D4A843] px-4 py-2 text-xs font-black text-[#0B0D12]"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách
        </Link>
      </div>
    );
  }

  const roleMeta = ROLE_META[fighter.role];
  const inCompare = compareIds.includes(fighter.id);

  const saveNote = async () => {
    await upsertFighterState(fighter.id, { serverDiffNote: noteDraft });
    showToast('Đã lưu ghi chú phiên bản cá nhân!', 'success');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#242B3A] bg-[#141821] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-[#D4A843]/50 hover:text-[#F7D57E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Danh sách võ sĩ
        </Link>
        <a
          href={fighter.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7D8798] hover:text-[#D4A843]"
        >
          Nguồn 98qvtw.com
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Hero Banner Card */}
      <div className="kof-card relative overflow-hidden rounded-2xl p-4 sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-[#D4A843]/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <FighterAvatar
            name={fighter.nameVi}
            imageUrl={fighter.imageUrl}
            rarity={fighter.rarity}
            role={fighter.role}
            size="xl"
          />

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-lg px-2 py-0.5 text-xs ${RARITY_META[fighter.rarity].badge}`}>
                {fighter.rarity}
              </span>
              <span
                className={`rounded-lg border px-2 py-0.5 text-xs font-bold ${roleMeta.bg} ${roleMeta.color} ${roleMeta.border}`}
              >
                {roleMeta.label}
              </span>
              {fighter.season && (
                <span className="rounded-lg border border-[#D4A843]/40 bg-[#D4A843]/15 px-2 py-0.5 text-xs font-bold text-[#F7D57E]">
                  Mùa {fighter.season}
                </span>
              )}
              {state.owned && (
                <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-300">
                  Đã sở hữu · {state.stars}★ {state.gates > 0 ? `· Môn ${state.gates}` : ''}{' '}
                  {state.weaponMax ? '· Vũ khí MAX' : ''}
                </span>
              )}
            </div>

            <div>
              <h1 className="text-2xl font-black tracking-tight text-[#F7D57E] sm:text-3xl">
                {fighter.nameVi}
              </h1>
              {fighter.nameZh && (
                <p className="text-xs text-[#98A2B3]">{fighter.nameZh}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#CBD5E1]">
              {fighter.releaseRaw && <span>📅 {fighter.releaseRaw}</span>}
              {fighter.soulType && (
                <span>
                  🔥 <span className="font-semibold text-[#F7D57E]">{fighter.soulType}</span>
                </span>
              )}
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={() => upsertFighterState(fighter.id, { owned: !state.owned })}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  state.owned
                    ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-[#242B3A] bg-[#0F131B] text-[#CBD5E1] hover:border-emerald-500/40'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {state.owned ? 'Đã sở hữu' : 'Đánh dấu sở hữu'}
              </button>
              <button
                onClick={() => upsertFighterState(fighter.id, { favorite: !state.favorite })}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  state.favorite
                    ? 'border-[#E04038]/50 bg-[#E04038]/20 text-[#FF8882]'
                    : 'border-[#242B3A] bg-[#0F131B] text-[#CBD5E1] hover:border-[#E04038]/40'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${state.favorite ? 'fill-current' : ''}`} />
                Yêu thích
              </button>
              <button
                onClick={() => toggleCompare(fighter.id)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  inCompare
                    ? 'border-[#D4A843] bg-[#D4A843]/20 text-[#F7D57E]'
                    : 'border-[#242B3A] bg-[#0F131B] text-[#CBD5E1] hover:border-[#D4A843]/50'
                }`}
              >
                <GitCompare className="h-3.5 w-3.5" />
                {inCompare ? 'Đang so sánh' : 'Thêm so sánh'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Personal Server Diff Note Alert (if present) */}
      {state.serverDiffNote && tab !== 'personal' && (
        <button
          onClick={() => setTab('personal')}
          className="flex w-full items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-left text-xs text-amber-200"
        >
          <NotebookPen className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <span className="font-bold">Ghi chú phiên bản riêng:</span> {state.serverDiffNote}
          </div>
        </button>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'skills', label: `Kĩ năng (${fighter.skills.length})`, icon: Sparkles },
            { id: 'fates', label: `Duyên & Nhãn`, icon: Shield },
            { id: 'backsoul', label: `Hồn lực sau (${fighter.backSoul.length})`, icon: Flame },
            { id: 'intro', label: 'Giới thiệu', icon: BookMarked },
            { id: 'personal', label: 'Cá nhân & Ghi chú', icon: NotebookPen },
          ] as const
        ).map(({ id: tid, label, icon: Icon }) => (
          <button
            key={tid}
            onClick={() => setTab(tid)}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              tab === tid
                ? 'border-[#D4A843]/60 bg-[#D4A843]/20 text-[#F7D57E]'
                : 'border-[#242B3A] bg-[#141821] text-[#98A2B3] hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      {tab === 'skills' && (
        <div className="space-y-3">
          {fighter.soulType && (
            <div className="kof-card rounded-2xl p-4">
              <div className="text-xs font-black uppercase tracking-wider text-[#D4A843]">
                Hồn lực chính
              </div>
              <div className="mt-1 text-sm font-bold text-[#F2F4F8]">{fighter.soulType}</div>
              {fighter.soulDesc && (
                <p className="mt-0.5 text-xs text-[#98A2B3]">{fighter.soulDesc}</p>
              )}
            </div>
          )}

          {fighter.skills.length === 0 ? (
            <div className="kof-card rounded-2xl p-8 text-center text-sm text-[#98A2B3]">
              Chưa có dữ liệu kĩ năng chi tiết cho võ sĩ này.
            </div>
          ) : (
            fighter.skills.map((sk, idx) => (
              <div key={idx} className="kof-card rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2 border-b border-[#202634] pb-2.5">
                  <span className="rounded-lg border border-[#D4A843]/40 bg-[#D4A843]/15 px-2.5 py-0.5 text-[11px] font-black text-[#F7D57E]">
                    {sk.tier}
                  </span>
                  <h3 className="text-base font-black text-[#F2F4F8]">{sk.name}</h3>
                </div>
                <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-[#CBD5E1]">
                  {sk.effects.map((eff, eIdx) => (
                    <li key={eIdx} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E04038]" />
                      <span>{eff}</span>
                    </li>
                  ))}
                </ul>
                {sk.scaling && (
                  <div className="mt-3 whitespace-pre-line rounded-xl border border-[#242B3A] bg-[#0E1118] px-3 py-2 text-xs font-medium text-[#F7D57E]">
                    {sk.scaling}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'fates' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="kof-card rounded-2xl p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-black uppercase tracking-wide text-[#F7D57E]">
              Duyên kích hoạt
            </h3>
            {fighter.fates.length === 0 ? (
              <p className="text-xs text-[#98A2B3]">Chưa có thông tin duyên.</p>
            ) : (
              fighter.fates.map((ft, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#202634] bg-[#0E1118] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[#F2F4F8]">{ft.name}</span>
                    <span className="rounded bg-[#1C2230] px-1.5 py-0.5 text-[10px] font-semibold text-[#98A2B3]">
                      {ft.type === 'team'
                        ? 'Đồng đội'
                        : ft.type === 'weapon'
                          ? 'Vũ khí'
                          : ft.type === 'badge'
                            ? 'Huy hiệu'
                            : ft.type === 'book'
                              ? 'Sách'
                              : 'Trang bị'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">{ft.description}</p>
                </div>
              ))
            )}
          </div>

          <div className="space-y-4">
            <div className="kof-card rounded-2xl p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-black uppercase tracking-wide text-[#F7D57E]">
                Nhãn (Tags)
              </h3>
              {fighter.characterTags.length > 0 && (
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-[#98A2B3]">Nhãn nhân vật</div>
                  <div className="flex flex-wrap gap-1.5">
                    {fighter.characterTags.map((t) => (
                      <span
                        key={t}
                        className="rounded-lg border border-[#2EA8D9]/40 bg-[#2EA8D9]/15 px-2.5 py-1 text-xs font-semibold text-[#7DD3FC]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {fighter.skillTags.length > 0 && (
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-[#98A2B3]">Nhãn kĩ năng</div>
                  <div className="flex flex-wrap gap-1.5">
                    {fighter.skillTags.map((t) => (
                      <span
                        key={t}
                        className="rounded-lg border border-[#D4A843]/40 bg-[#D4A843]/15 px-2.5 py-1 text-xs font-semibold text-[#F7D57E]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {fighter.characterTags.length === 0 && fighter.skillTags.length === 0 && (
                <p className="text-xs text-[#98A2B3]">Không có nhãn đặc biệt.</p>
              )}
            </div>

            <div className="kof-card rounded-2xl p-4 sm:p-5 space-y-2">
              <h3 className="text-sm font-black uppercase tracking-wide text-[#F7D57E]">
                Duyên ngầm
              </h3>
              {fighter.hiddenFates.length > 0 ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {fighter.hiddenFates.map((h) => (
                      <span
                        key={h}
                        className="rounded-lg border border-[#A855F7]/40 bg-[#A855F7]/15 px-2.5 py-1 text-xs font-semibold text-[#D8B4FE]"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                  {fighter.hiddenFateNote && (
                    <p className="text-xs text-[#98A2B3]">{fighter.hiddenFateNote}</p>
                  )}
                </>
              ) : (
                <p className="text-xs text-[#98A2B3]">Chưa có dữ liệu duyên ngầm.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'backsoul' && (
        <div className="space-y-2.5">
          {fighter.backSoul.length === 0 ? (
            <div className="kof-card rounded-2xl p-8 text-center text-sm text-[#98A2B3]">
              Võ sĩ này chưa có dữ liệu Hồn lực mặt sau.
            </div>
          ) : (
            fighter.backSoul.map((bs) => {
              const reached = state.backSoulLevel >= bs.star;
              return (
                <div
                  key={bs.star}
                  className={`kof-card rounded-2xl p-4 ${reached ? 'border-[#D4A843]/60' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-sm font-black text-[#F7D57E]">
                      {Array.from({ length: bs.star }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-[#D4A843] text-[#D4A843]" />
                      ))}
                      <span className="ml-1">{bs.star} Sao</span>
                    </div>
                    <button
                      onClick={() => upsertFighterState(fighter.id, { backSoulLevel: bs.star })}
                      className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition ${
                        reached
                          ? 'bg-[#D4A843]/20 text-[#F7D57E]'
                          : 'bg-[#1C2230] text-[#98A2B3] hover:text-white'
                      }`}
                    >
                      {reached ? 'Đã đạt' : 'Đặt mốc'}
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#CBD5E1]">
                    {bs.text}
                  </p>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'intro' && (
        <div className="kof-card rounded-2xl p-5 space-y-3 text-sm text-[#CBD5E1]">
          <InfoRow label="Tên tiếng Trung" value={fighter.nameZh} />
          <InfoRow label="Sở hữu lần đầu" value={fighter.releaseRaw} />
          <InfoRow label="Quy tắc chiêu mộ" value={fighter.sourceRule} />
          <InfoRow label="Lồng tiếng" value={fighter.voiceActor} />
          <InfoRow label="Trường phái" value={fighter.fightingStyle} />
          <InfoRow label="Tự thuật" value={fighter.quote} />
          {fighter.bio && (
            <div className="border-t border-[#202634] pt-3">
              <div className="text-xs font-bold uppercase tracking-wide text-[#D4A843]">
                Tiểu sử nhân vật
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed">{fighter.bio}</p>
            </div>
          )}
        </div>
      )}

      {tab === 'personal' && (
        <div className="kof-card rounded-2xl p-5 space-y-5">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wide text-[#F7D57E]">
              Theo dõi tiến độ tài khoản
            </h3>
            <p className="mt-0.5 text-xs text-[#98A2B3]">
              Dữ liệu này lưu riêng trong máy bạn — không bao giờ bị ghi đè khi app tự cập nhật.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#CBD5E1]">Trạng thái</span>
              <select
                value={state.status}
                onChange={(e) =>
                  upsertFighterState(fighter.id, {
                    status: e.target.value as typeof state.status,
                    owned: e.target.value === 'owned' || e.target.value === 'building',
                  })
                }
                className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] px-3 py-2 text-xs text-[#F2F4F8]"
              >
                <option value="none">Chưa có</option>
                <option value="target">Mục tiêu chiêu mộ</option>
                <option value="owned">Đã sở hữu</option>
                <option value="building">Đang nuôi chủ lực</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#CBD5E1]">Số sao ({state.stars}★)</span>
              <input
                type="range"
                min={1}
                max={7}
                value={state.stars}
                onChange={(e) => upsertFighterState(fighter.id, { stars: Number(e.target.value) })}
                className="w-full accent-[#D4A843]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#CBD5E1]">Bát môn (Môn {state.gates}/8)</span>
              <input
                type="range"
                min={0}
                max={8}
                value={state.gates}
                onChange={(e) => upsertFighterState(fighter.id, { gates: Number(e.target.value) })}
                className="w-full accent-[#38BDF8]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#CBD5E1]">
                Hồn lực mặt sau ({state.backSoulLevel}/5⭐️)
              </span>
              <input
                type="range"
                min={0}
                max={5}
                value={state.backSoulLevel}
                onChange={(e) =>
                  upsertFighterState(fighter.id, { backSoulLevel: Number(e.target.value) })
                }
                className="w-full accent-[#E04038]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#CBD5E1]">Huy hiệu</span>
              <input
                type="text"
                value={state.badge}
                onChange={(e) => upsertFighterState(fighter.id, { badge: e.target.value })}
                placeholder="VD: Huy hiệu Động đất"
                className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] px-3 py-2 text-xs text-[#F2F4F8]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#CBD5E1]">Sách</span>
              <input
                type="text"
                value={state.book}
                onChange={(e) => upsertFighterState(fighter.id, { book: e.target.value })}
                placeholder="VD: Sách Karate"
                className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] px-3 py-2 text-xs text-[#F2F4F8]"
              />
            </label>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#F2F4F8]">
            <input
              type="checkbox"
              checked={state.weaponMax}
              onChange={(e) => upsertFighterState(fighter.id, { weaponMax: e.target.checked })}
              className="h-4 w-4 rounded accent-[#D4A843]"
            />
            Đã thức tỉnh Vũ khí MAX
          </label>

          <div className="space-y-2 border-t border-[#202634] pt-4">
            <label className="text-xs font-bold text-[#F7D57E]">
              Ghi chú riêng theo phiên bản server của bạn
            </label>
            <textarea
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Ghi lại điểm khác biệt (chỉ số, tên kĩ năng, hiệu ứng bị chỉnh sửa ở server bạn chơi, hoặc mẹo build riêng)..."
              className="w-full rounded-xl border border-[#242B3A] bg-[#0E1118] p-3 text-xs leading-relaxed text-[#F2F4F8] focus:border-[#D4A843] focus:outline-none"
            />
            <button
              onClick={saveNote}
              className="rounded-xl bg-gradient-to-r from-[#D4A843] to-[#E04038] px-4 py-2 text-xs font-black text-[#0B0D12]"
            >
              Lưu ghi chú
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <span className="w-36 shrink-0 text-xs font-semibold text-[#98A2B3]">{label}</span>
      <span className="text-[13px] text-[#F2F4F8]">{value}</span>
    </div>
  );
}
