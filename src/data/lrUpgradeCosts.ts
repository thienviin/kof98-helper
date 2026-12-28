// Exact Tư chất 15 upgrade costs sourced from:
// - Star-up & Rank-up: user-provided tables (kofjav.com)
// - Eight Gates (Nhất Môn -> Bát Môn / 15+): kofjav.com/2018/06/27/bat-mon/

export interface StarCostStep {
  from: number;
  to: number;
  mvn: number;
}

export const LR_STAR_COSTS: StarCostStep[] = [
  { from: 3, to: 4, mvn: 80 },
  { from: 4, to: 5, mvn: 180 },
  { from: 5, to: 6, mvn: 280 },
  { from: 6, to: 7, mvn: 420 },
];

export const LR_RANK_TIERS = [
  'Trắng',
  'Lục',
  'Lục +1',
  'Lục +2',
  'Lam',
  'Lam +1',
  'Lam +2',
  'Lam +3',
  'Tím',
  'Tím +1',
  'Tím +2',
  'Tím +3',
  'Tím +4',
  'Cam',
  'Cam +1',
  'Cam +2',
  'Cam +3',
  'Cam +4',
  'Cam +5',
  'Đỏ',
  'Đỏ +1',
  'Đỏ +2',
  'Đỏ +3',
  'Đỏ +4',
] as const;

export interface RankCostStep {
  fromIdx: number;
  toIdx: number;
  from: string;
  to: string;
  thuoc: number;
  chinh: number;
  phu: number; // per type (x2 types)
  badgeCls: string;
}

export const LR_RANK_COLORS: Record<string, string> = {
  Trắng: 'bg-slate-200/90 text-slate-900',
  Lục: 'bg-emerald-500/85 text-white',
  Lam: 'bg-sky-500/85 text-white',
  Tím: 'bg-purple-500/85 text-white',
  Cam: 'bg-amber-500/90 text-slate-950',
  Đỏ: 'bg-red-600/90 text-white',
};

export function getRankBadgeCls(label: string): string {
  const base = label.split(' ')[0];
  return LR_RANK_COLORS[base] || 'bg-slate-600 text-white';
}

export const LR_RANK_COSTS: RankCostStep[] = [
  { fromIdx: 0, toIdx: 1, from: 'Trắng', to: 'Lục', thuoc: 6, chinh: 1, phu: 1, badgeCls: getRankBadgeCls('Lục') },
  { fromIdx: 1, toIdx: 2, from: 'Lục', to: 'Lục +1', thuoc: 18, chinh: 4, phu: 4, badgeCls: getRankBadgeCls('Lục') },
  { fromIdx: 2, toIdx: 3, from: 'Lục +1', to: 'Lục +2', thuoc: 24, chinh: 10, phu: 5, badgeCls: getRankBadgeCls('Lục') },
  { fromIdx: 3, toIdx: 4, from: 'Lục +2', to: 'Lam', thuoc: 36, chinh: 20, phu: 7, badgeCls: getRankBadgeCls('Lam') },
  { fromIdx: 4, toIdx: 5, from: 'Lam', to: 'Lam +1', thuoc: 50, chinh: 30, phu: 10, badgeCls: getRankBadgeCls('Lam') },
  { fromIdx: 5, toIdx: 6, from: 'Lam +1', to: 'Lam +2', thuoc: 67, chinh: 42, phu: 14, badgeCls: getRankBadgeCls('Lam') },
  { fromIdx: 6, toIdx: 7, from: 'Lam +2', to: 'Lam +3', thuoc: 100, chinh: 51, phu: 17, badgeCls: getRankBadgeCls('Lam') },
  { fromIdx: 7, toIdx: 8, from: 'Lam +3', to: 'Tím', thuoc: 150, chinh: 78, phu: 26, badgeCls: getRankBadgeCls('Tím') },
  { fromIdx: 8, toIdx: 9, from: 'Tím', to: 'Tím +1', thuoc: 200, chinh: 102, phu: 34, badgeCls: getRankBadgeCls('Tím') },
  { fromIdx: 9, toIdx: 10, from: 'Tím +1', to: 'Tím +2', thuoc: 335, chinh: 162, phu: 54, badgeCls: getRankBadgeCls('Tím') },
  { fromIdx: 10, toIdx: 11, from: 'Tím +2', to: 'Tím +3', thuoc: 540, chinh: 246, phu: 82, badgeCls: getRankBadgeCls('Tím') },
  { fromIdx: 11, toIdx: 12, from: 'Tím +3', to: 'Tím +4', thuoc: 670, chinh: 330, phu: 110, badgeCls: getRankBadgeCls('Tím') },
  { fromIdx: 12, toIdx: 13, from: 'Tím +4', to: 'Cam', thuoc: 1010, chinh: 480, phu: 160, badgeCls: getRankBadgeCls('Cam') },
  { fromIdx: 13, toIdx: 14, from: 'Cam', to: 'Cam +1', thuoc: 1340, chinh: 645, phu: 215, badgeCls: getRankBadgeCls('Cam') },
  { fromIdx: 14, toIdx: 15, from: 'Cam +1', to: 'Cam +2', thuoc: 2100, chinh: 1005, phu: 335, badgeCls: getRankBadgeCls('Cam') },
  { fromIdx: 15, toIdx: 16, from: 'Cam +2', to: 'Cam +3', thuoc: 2690, chinh: 1515, phu: 505, badgeCls: getRankBadgeCls('Cam') },
  { fromIdx: 16, toIdx: 17, from: 'Cam +3', to: 'Cam +4', thuoc: 3360, chinh: 2010, phu: 670, badgeCls: getRankBadgeCls('Cam') },
  { fromIdx: 17, toIdx: 18, from: 'Cam +4', to: 'Cam +5', thuoc: 4200, chinh: 2265, phu: 755, badgeCls: getRankBadgeCls('Cam') },
  { fromIdx: 18, toIdx: 19, from: 'Cam +5', to: 'Đỏ', thuoc: 3360, chinh: 2520, phu: 840, badgeCls: getRankBadgeCls('Đỏ') },
  { fromIdx: 19, toIdx: 20, from: 'Đỏ', to: 'Đỏ +1', thuoc: 4800, chinh: 3540, phu: 1180, badgeCls: getRankBadgeCls('Đỏ') },
  { fromIdx: 20, toIdx: 21, from: 'Đỏ +1', to: 'Đỏ +2', thuoc: 5400, chinh: 4030, phu: 1340, badgeCls: getRankBadgeCls('Đỏ') },
  { fromIdx: 21, toIdx: 22, from: 'Đỏ +2', to: 'Đỏ +3', thuoc: 5400, chinh: 4030, phu: 1340, badgeCls: getRankBadgeCls('Đỏ') },
  { fromIdx: 22, toIdx: 23, from: 'Đỏ +3', to: 'Đỏ +4', thuoc: 5400, chinh: 4030, phu: 1340, badgeCls: getRankBadgeCls('Đỏ') },
];

export interface GateBeadCost {
  bead: number; // 1..5
  lrShards: number; // Mảnh võ sĩ
  gems: number; // Đá thức tỉnh
  extraShards: number; // Mảnh vạn năng
  badgeChest: number; // Rương Huy hiệu
  bookChest: number; // Rương Sách
  weapons: number; // Vũ khí thức tỉnh
  goldWan: number; // Vàng (đơn vị: vạn = 10,000)
}

export interface GateInfo {
  gate: number; // 1..8
  name: string;
  kanji: string;
  effect: string;
  stats: string;
  requirements: string[];
  beads: GateBeadCost[];
}

export const LR_GATE_COSTS: GateInfo[] = [
  {
    gate: 1,
    name: 'Nhất Môn',
    kanji: '開',
    effect: '+3% tỷ lệ chí mạng (riêng Oswald +5% đỡ đòn)',
    stats: '+860 Công · +340 Thủ · +4,600 HP',
    requirements: [
      'Võ sĩ đạt Đẳng Cam +1 trở lên',
      'Võ sĩ đạt 5 sao trở lên',
      'Tổng lv hồn lực trên 40',
    ],
    beads: [
      { bead: 1, lrShards: 4, gems: 0, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 90 },
      { bead: 2, lrShards: 4, gems: 0, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 120 },
      { bead: 3, lrShards: 5, gems: 2, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 140 },
      { bead: 4, lrShards: 6, gems: 2, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 160 },
      { bead: 5, lrShards: 6, gems: 2, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 180 },
    ],
  },
  {
    gate: 2,
    name: 'Nhị Môn',
    kanji: '休',
    effect: 'MAX Nội tại',
    stats: '+860 Công · +340 Thủ · +4,600 HP',
    requirements: [
      'Nhất môn đạt 4 ngọc trở lên',
      'Tổng số sao thức tỉnh trang bị trên 10',
      'Phím lắp vào (sơ/trung/cao cấp) đạt tổng 600 lv trở lên (mở full 3 khung - lv 84)',
    ],
    beads: [
      { bead: 1, lrShards: 6, gems: 2, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 120 },
      { bead: 2, lrShards: 6, gems: 2, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 150 },
      { bead: 3, lrShards: 8, gems: 2, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 180 },
      { bead: 4, lrShards: 8, gems: 2, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 210 },
      { bead: 5, lrShards: 10, gems: 3, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 240 },
    ],
  },
  {
    gate: 3,
    name: 'Tam Môn',
    kanji: '生',
    effect: '+6% tỷ lệ tung độc chiêu',
    stats: '+860 Công · +340 Thủ · +4,600 HP',
    requirements: [
      'Nhị môn đạt 4 ngọc trở lên',
      'Võ sĩ đạt Đẳng Cam +2 trở lên',
      'Tổng lv hồn lực trên 60',
    ],
    beads: [
      { bead: 1, lrShards: 8, gems: 2, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 150 },
      { bead: 2, lrShards: 8, gems: 2, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 190 },
      { bead: 3, lrShards: 10, gems: 3, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 230 },
      { bead: 4, lrShards: 12, gems: 3, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 270 },
      { bead: 5, lrShards: 12, gems: 4, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 300 },
    ],
  },
  {
    gate: 4,
    name: 'Tứ Môn',
    kanji: '傷',
    effect: 'MAX Độc chiêu',
    stats: '+860 Công · +340 Thủ · +4,600 HP',
    requirements: [
      'Tam môn đạt 4 ngọc trở lên',
      'Võ sĩ đạt 6 sao trở lên',
      '3 võ sĩ duyên ngầm đạt Đẳng Tím +3 trở lên',
    ],
    beads: [
      { bead: 1, lrShards: 10, gems: 3, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 180 },
      { bead: 2, lrShards: 10, gems: 3, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 230 },
      { bead: 3, lrShards: 12, gems: 5, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 270 },
      { bead: 4, lrShards: 15, gems: 5, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 320 },
      { bead: 5, lrShards: 15, gems: 0, extraShards: 0, badgeChest: 1, bookChest: 0, weapons: 0, goldWan: 360 },
    ],
  },
  {
    gate: 5,
    name: 'Ngũ Môn',
    kanji: '杜',
    effect: '+10% HP & +10% Công (chế độ võ đài & liên server)',
    stats: '+920 Công · +340 Thủ · +5,200 HP',
    requirements: [
      'Tứ môn đạt 5 ngọc',
      'Võ sĩ đạt Đẳng Cam +3 trở lên',
      'Mở Nhị môn cho 3 võ sĩ duyên ngầm',
    ],
    beads: [
      { bead: 1, lrShards: 12, gems: 3, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 240 },
      { bead: 2, lrShards: 12, gems: 3, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 300 },
      { bead: 3, lrShards: 15, gems: 4, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 360 },
      { bead: 4, lrShards: 15, gems: 4, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 420 },
      { bead: 5, lrShards: 21, gems: 6, extraShards: 0, badgeChest: 0, bookChest: 1, weapons: 0, goldWan: 480 },
    ],
  },
  {
    gate: 6,
    name: 'Lục Môn',
    kanji: '景',
    effect: 'Mở SMAX Tuyệt kỹ',
    stats: '+920 Công · +340 Thủ · +5,200 HP',
    requirements: [
      'Ngũ môn đạt 5 ngọc',
      'Mở toàn bộ phím',
      'Tất cả phím lắp vào phải từ Cam trở lên',
      'Phím lắp vào (sơ/trung/cao cấp) đạt tổng 1200 lv trở lên',
    ],
    beads: [
      { bead: 1, lrShards: 16, gems: 4, extraShards: 5, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 360 },
      { bead: 2, lrShards: 20, gems: 8, extraShards: 5, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 450 },
      { bead: 3, lrShards: 24, gems: 8, extraShards: 6, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 540 },
      { bead: 4, lrShards: 28, gems: 0, extraShards: 0, badgeChest: 1, bookChest: 1, weapons: 0, goldWan: 630 },
      { bead: 5, lrShards: 0, gems: 10, extraShards: 8, badgeChest: 0, bookChest: 0, weapons: 1, goldWan: 720 },
    ],
  },
  {
    gate: 7,
    name: 'Thất Môn',
    kanji: '驚',
    effect: '+15% HP & +15% Công (đấu trường & liên server)',
    stats: '+920 Công · +340 Thủ · +5,200 HP',
    requirements: [
      'Lục môn đạt 5 ngọc',
      'Võ sĩ đạt Đẳng Cam +4 trở lên',
      'Tổng số sao thức tỉnh trang bị trên 25',
    ],
    beads: [
      { bead: 1, lrShards: 15, gems: 8, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 480 },
      { bead: 2, lrShards: 15, gems: 8, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 600 },
      { bead: 3, lrShards: 20, gems: 10, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 720 },
      { bead: 4, lrShards: 20, gems: 12, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 840 },
      { bead: 5, lrShards: 30, gems: 0, extraShards: 0, badgeChest: 1, bookChest: 1, weapons: 0, goldWan: 960 },
    ],
  },
  {
    gate: 8,
    name: 'Bát Môn',
    kanji: '死',
    effect: 'Nâng tư chất 15 → 15+',
    stats: '+920 Công · +340 Thủ · +5,200 HP',
    requirements: [
      'Thất môn đạt 5 ngọc',
      'Phím lắp vào (sơ/trung/cao cấp) đạt tổng 1600 lv trở lên',
      'Mở Ngũ môn cho 3 võ sĩ duyên ngầm',
    ],
    beads: [
      { bead: 1, lrShards: 25, gems: 15, extraShards: 18, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 600 },
      { bead: 2, lrShards: 0, gems: 15, extraShards: 27, badgeChest: 0, bookChest: 1, weapons: 0, goldWan: 750 },
      { bead: 3, lrShards: 40, gems: 0, extraShards: 0, badgeChest: 1, bookChest: 0, weapons: 1, goldWan: 900 },
      { bead: 4, lrShards: 60, gems: 0, extraShards: 0, badgeChest: 1, bookChest: 0, weapons: 1, goldWan: 1050 },
      { bead: 5, lrShards: 0, gems: 26, extraShards: 0, badgeChest: 0, bookChest: 1, weapons: 1, goldWan: 1200 },
    ],
  },
];

export interface GateTotals {
  lrShards: number;
  gems: number;
  extraShards: number;
  badgeChest: number;
  bookChest: number;
  weapons: number;
  goldWan: number;
}

export function sumGateBeads(beads: GateBeadCost[]): GateTotals {
  return beads.reduce<GateTotals>(
    (acc, b) => ({
      lrShards: acc.lrShards + b.lrShards,
      gems: acc.gems + b.gems,
      extraShards: acc.extraShards + b.extraShards,
      badgeChest: acc.badgeChest + b.badgeChest,
      bookChest: acc.bookChest + b.bookChest,
      weapons: acc.weapons + b.weapons,
      goldWan: acc.goldWan + b.goldWan,
    }),
    { lrShards: 0, gems: 0, extraShards: 0, badgeChest: 0, bookChest: 0, weapons: 0, goldWan: 0 }
  );
}

export function formatGoldWan(wan: number): string {
  if (wan >= 100) return `${(wan / 100).toFixed(wan % 100 === 0 ? 0 : 1)}M`;
  return `${wan} vạn`;
}
