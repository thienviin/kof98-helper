export type OrochiElementId =
  | 'earth'
  | 'tooth'
  | 'beast'
  | 'wind'
  | 'thunder'
  | 'flame'
  | 'dark'
  | 'death';

export type OrochiBranchChoice = 'left' | 'right' | 'both';

export interface OrochiTalent {
  id: string;
  tier: 1 | 2 | 3; // 1 = hàng dưới, 2 = hàng giữa, 3 = hàng trên cùng
  side: 'left' | 'right';
  codeEn: string;
  nameVi: string;
  shortBuff: string;
  descVi: string;
  descEn: string;
  imageUrl: string;
  serverNote?: string;
}

export interface OrochiElement {
  id: OrochiElementId;
  order: number;
  nameVi: string;
  nameEn: string;
  slotIndex: number | null; // 0..5 = Ô 1..6, null = Toàn đội (Ám / Tử)
  targetLabel: string;
  roleHint: string;
  unlockCondition: string;
  orbBonus: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  accentGlow: string;
  talents: OrochiTalent[];
}

export type OrochiBuild = Record<OrochiElementId, { t1: OrochiBranchChoice; t2: OrochiBranchChoice; t3: OrochiBranchChoice }>;

export const OROCHI_FEATURE_ID = 'sức-mạnh-orochi';
export const OROCHI_FEATURE_ROUTE = `/feature/${encodeURIComponent(OROCHI_FEATURE_ID)}`;
export const OROCHI_BUILD_STORAGE_KEY = 'kof98_helper_orochi_build_v1';

export const OROCHI_ELEMENTS: OrochiElement[] = [
  {
    id: 'earth',
    order: 1,
    nameVi: 'Địa',
    nameEn: 'Earth',
    slotIndex: 0,
    targetLabel: 'Ô số 1 (Hàng trước 1)',
    roleHint: 'Chống chịu, đỡ đòn, chia sẻ sát thương bảo vệ Ô số 6',
    unlockCondition: 'Mở mặc định khi mở khóa Sức mạnh Orochi (Lv 75 · Server 30 ngày)',
    orbBonus: 'Ô 1 tăng cấp: Công + Thủ · Thức tỉnh: Tỉ lệ chí mạng',
    accentText: 'text-amber-300',
    accentBg: 'bg-amber-500/15',
    accentBorder: 'border-amber-400/40',
    accentGlow: 'shadow-[0_0_24px_-10px_rgba(245,158,11,0.55)]',
    talents: [
      {
        id: 'earth-1',
        tier: 1,
        side: 'left',
        codeEn: 'Earth·I',
        nameVi: 'Thạch phu · Bền',
        shortBuff: 'Tung TK: +16% Tỉ lệ đỡ đòn (2 lượt)',
        descVi: 'Cường hóa võ sĩ vị trí số 1: Khi tung tuyệt kĩ, giúp bản thân tăng 16% tỉ lệ đỡ đòn trong 2 lượt.',
        descEn: 'Enhance Slot 1 Fighter. Increase own Block by 16% for 2 rounds after release ULT.',
        imageUrl: './images/orochi-power/earth-1.png',
      },
      {
        id: 'earth-2',
        tier: 1,
        side: 'right',
        codeEn: 'Earth·II',
        nameVi: 'Thạch phu · Bỉ',
        shortBuff: 'Tung TK: +14% Chặn chí mạng (2 lượt)',
        descVi: 'Cường hóa võ sĩ vị trí số 1: Khi tung tuyệt kĩ, giúp bản thân tăng 14% tỉ lệ chặn chí mạng trong 2 lượt.',
        descEn: 'Enhance Slot 1 Fighter. Increase own Anti CRIT by 14% for 2 rounds after release ULT.',
        imageUrl: './images/orochi-power/earth-2.png',
      },
      {
        id: 'earth-3',
        tier: 2,
        side: 'left',
        codeEn: 'Earth·III',
        nameVi: 'Mạch đất · Nguyên',
        shortBuff: 'HP >30%: Gánh hộ 10% ST cho Ô số 6',
        descVi: 'Cường hóa võ sĩ vị trí số 1: Khi HP bản thân cao hơn 30%, giúp võ sĩ vị trí số 6 chia sẻ 10% sát thương, duy trì cả trận.',
        descEn: "Enhance Slot 1 Fighter. When own's HP is higher than 30%, share 10% Damage for slot 6 fighter, sustain for whole battle.",
        imageUrl: './images/orochi-power/earth-3.png',
      },
      {
        id: 'earth-4',
        tier: 2,
        side: 'right',
        codeEn: 'Earth·IV',
        nameVi: 'Mạch đất · Bản',
        shortBuff: 'HP >10%: Gánh 5% ST cho Ô 6 (giảm 95% ST nhận)',
        descVi: 'Cường hóa võ sĩ vị trí số 1: Khi HP bản thân cao hơn 10%, giúp võ sĩ vị trí số 6 chia sẻ 5% sát thương, sát thương chia sẻ này bản thân nhận phải giảm 95%, duy trì cả trận.',
        descEn: "Enhance Slot 1 Fighter. When own's HP is higher than 10%, share 5% Damage for slot 6 fighter, the damage that receive will be reduce 95%, sustain for whole battle.",
        imageUrl: './images/orochi-power/earth-4.png',
      },
      {
        id: 'earth-5',
        tier: 3,
        side: 'left',
        codeEn: 'Earth·V',
        nameVi: 'Biến đổi · Mạch đất',
        shortBuff: '+16% Lực chặn chí mạng · Nhân đôi chia sẻ ST Mạch đất',
        descVi: 'Cường hóa võ sĩ vị trí số 1: Khi vào trận, vĩnh viễn tăng 16% lực chặn chí mạng. Tỉ lệ chia sẻ sát thương từ "Mạch đất" gấp đôi.',
        descEn: 'Enhance Slot 1 Fighter. Permanently increase 16% Anti CRIT power when debut. Damage sharing ratio provided by "Earth Vein" is doubled.',
        imageUrl: './images/orochi-power/earth-5.png',
      },
      {
        id: 'earth-6',
        tier: 3,
        side: 'right',
        codeEn: 'Earth·VI',
        nameVi: 'Biến đổi · Thạch phu',
        shortBuff: '+20% Kháng ST · Gấp đôi Thạch phu cho cả hàng dọc',
        descVi: 'Cường hóa võ sĩ vị trí số 1: Khi vào trận, vĩnh viễn tăng 20% tỉ lệ kháng sát thương. Khi tung tuyệt kĩ, trị số buff "Thạch phu" cung cấp gấp đôi và có hiệu lực lên tất cả người cùng hàng dọc.',
        descEn: 'Enhance Slot 1 Fighter. Permanently increase 20% Res Rate when debut. The buff value provided by "Stone Skin" is doubled and takes effect for all fighters in the same column.',
        imageUrl: './images/orochi-power/earth-6.png',
      },
    ],
  },
  {
    id: 'tooth',
    order: 2,
    nameVi: 'Nha',
    nameEn: 'Tooth',
    slotIndex: 1,
    targetLabel: 'Ô số 2 (Hàng trước 2)',
    roleHint: 'Bị đánh giảm ST địch, phản đòn, câm lặng / cấm chiêu bỏ qua miễn khống',
    unlockCondition: 'Giá trị năng lượng Địa đạt 150 (1 viên đỏ)',
    orbBonus: 'Ô 2 tăng cấp: Thủ + HP · Thức tỉnh: Tỉ lệ chặn chí mạng',
    accentText: 'text-emerald-300',
    accentBg: 'bg-emerald-500/15',
    accentBorder: 'border-emerald-400/40',
    accentGlow: 'shadow-[0_0_24px_-10px_rgba(16,185,129,0.55)]',
    talents: [
      {
        id: 'tooth-1',
        tier: 1,
        side: 'left',
        codeEn: 'Tooth·I',
        nameVi: 'Tróc da · Tụ',
        shortBuff: 'Bị đánh: Giảm 5% ST hàng sau địch (1 lượt)',
        descVi: 'Cường hóa võ sĩ vị trí số 2: Khi bị đánh, giảm hàng sau kẻ địch 5% tỉ lệ cường hóa sát thương 1 lượt (không thể hóa giải, cộng dồn debuff khác cùng loại), mỗi lượt kích hoạt 1 lần.',
        descEn: 'Enhance Slot 2 Fighter. Reduces the damage rate of enemies in the back row by 5% for 1 round when been attacked (Unable to dispel, stackable), 1 time/round.',
        imageUrl: './images/orochi-power/tooth-1.png',
      },
      {
        id: 'tooth-2',
        tier: 1,
        side: 'right',
        codeEn: 'Tooth·II',
        nameVi: 'Tróc da · Đơn',
        shortBuff: 'Bị đánh: Giảm 10% ST địch gây ST cao nhất (1 lượt)',
        descVi: 'Cường hóa võ sĩ vị trí số 2: Khi bị đánh, giảm kẻ địch tích lũy gây sát thương nhiều nhất 10% tỉ lệ cường hóa sát thương 1 lượt (không thể hóa giải, cộng dồn debuff khác cùng loại), mỗi lượt kích hoạt 1 lần.',
        descEn: 'Enhance Slot 2 Fighter. Reduces the damage rate of enemy with the highest damage dealt by 10% for 1 round (Unable to dispel, stackable), 1 time/round.',
        imageUrl: './images/orochi-power/tooth-2.png',
      },
      {
        id: 'tooth-3',
        tier: 2,
        side: 'left',
        codeEn: 'Tooth·III',
        nameVi: 'Răng nhọn · Lặng',
        shortBuff: 'Bị đánh: 20% Câm lặng 1 địch (bỏ qua miễn khống)',
        descVi: 'Cường hóa võ sĩ vị trí số 2: Khi bị đánh, 20% tỉ lệ câm lặng kẻ địch ngẫu nhiên 1 lượt (bỏ qua miễn dịch hiệu ứng xấu, không bị tỉ lệ khống chế và miễn khống ảnh hưởng), mỗi lượt kích hoạt 1 lần.',
        descEn: "Enhance Slot 2 Fighter. 20% chance to Silence random enemy for 1 round when been attacked (Ignore Debuff Immunity, not affected by Control/Control-free Rate), 1 time/round.",
        imageUrl: './images/orochi-power/tooth-3.png',
      },
      {
        id: 'tooth-4',
        tier: 2,
        side: 'right',
        codeEn: 'Tooth·IV',
        nameVi: 'Răng nhọn · Cấm',
        shortBuff: 'Bị đánh: 20% Cấm chiêu 1 địch (bỏ qua miễn khống)',
        descVi: 'Cường hóa võ sĩ vị trí số 2: Khi bị đánh, 20% tỉ lệ cấm chiêu kẻ địch ngẫu nhiên 1 lượt (bỏ qua miễn dịch hiệu ứng xấu, không bị tỉ lệ khống chế và miễn khống ảnh hưởng), mỗi lượt kích hoạt 1 lần.',
        descEn: "Enhance Slot 2 Fighter. 20% chance to Skill Ban random enemy for 1 round when been attacked (Ignore Debuff Immunity, not affected by Control/Control-free Rate), 1 time/round.",
        imageUrl: './images/orochi-power/tooth-4.png',
      },
      {
        id: 'tooth-5',
        tier: 3,
        side: 'left',
        codeEn: 'Tooth·V',
        nameVi: 'Biến đổi · Răng nhọn',
        shortBuff: '+16% Kháng ST TK · Răng nhọn lên 60% không giới hạn lượt',
        descVi: 'Cường hóa võ sĩ vị trí số 2: Khi vào trận, vĩnh viễn tăng 16% kháng sát thương tuyệt kĩ. Tỉ lệ kích hoạt câm lặng hoặc cấm chiêu "Răng nhọn" tăng thành 60% và không giới hạn số lần kích hoạt lại (trừ mục tiêu đang bị hiệu ứng này).',
        descEn: 'Enhance Slot 2 Fighter. Permanently increase 16% ULT Res when debut. The probability of "Tooth Blade" triggering Silent or Skill Ban is increased to 60% with no trigger limit.',
        imageUrl: './images/orochi-power/tooth-5.png',
      },
      {
        id: 'tooth-6',
        tier: 3,
        side: 'right',
        codeEn: 'Tooth·VI',
        nameVi: 'Biến đổi · Tróc da',
        shortBuff: '+32% Tỉ lệ phản đòn · Tróc da kích 3 lần & cộng dồn 3 lần',
        descVi: 'Cường hóa võ sĩ vị trí số 2: Khi vào trận, vĩnh viễn tăng 32% tỉ lệ phản đòn. Hiệu quả "Tróc da" biến thành có thể kích hoạt 3 lần mỗi lượt và cộng dồn tối đa 3 lần.',
        descEn: 'Enhance Slot 2 Fighter. Permanently increase 32% Reflect Rate when debut. "Barb" can trigger 3 times each round and stack up to 3 times.',
        imageUrl: './images/orochi-power/tooth-6.png',
      },
    ],
  },
  {
    id: 'beast',
    order: 3,
    nameVi: 'Thú',
    nameEn: 'Beast',
    slotIndex: 2,
    targetLabel: 'Ô số 3 (Hàng trước 3)',
    roleHint: 'Gây ST thêm theo % HP tối đa, buff cả hàng ngang khi bị đánh',
    unlockCondition: 'Địa 150 + Nha 150 (tổng 2 viên đỏ)',
    orbBonus: 'Ô 3 tăng cấp: HP + Công · Thức tỉnh: Tỉ lệ đỡ đòn',
    accentText: 'text-orange-300',
    accentBg: 'bg-orange-500/15',
    accentBorder: 'border-orange-400/40',
    accentGlow: 'shadow-[0_0_24px_-10px_rgba(249,115,22,0.55)]',
    talents: [
      {
        id: 'beast-1',
        tier: 1,
        side: 'left',
        codeEn: 'Beast·I',
        nameVi: 'Cuồng dã · Đơn',
        shortBuff: 'Tung TK: Gây thêm ST = 8% HP tối đa lên 1 địch',
        descVi: 'Cường hóa võ sĩ vị trí số 3: Khi tung tuyệt kĩ (trừ phản công và truy kích), gây sát thương thêm bằng 8% giới hạn HP bản thân lên 1 kẻ địch ngẫu nhiên đánh trúng.',
        descEn: 'Enhance Slot 3 Fighter. Deal extra damage equal to 8% of MAX HP to one random enemy hit when releasing ULT (Except Counterattack & Chase Attack).',
        imageUrl: './images/orochi-power/beast-1.png',
      },
      {
        id: 'beast-2',
        tier: 1,
        side: 'right',
        codeEn: 'Beast·II',
        nameVi: 'Cuồng dã · Đa',
        shortBuff: 'Tung TK: Gây thêm ST = 4% HP tối đa lên mọi địch trúng',
        descVi: 'Cường hóa võ sĩ vị trí số 3: Khi tung tuyệt kĩ (trừ phản công và truy kích), gây sát thương thêm bằng 4% giới hạn HP bản thân lên tất cả kẻ địch đánh trúng.',
        descEn: 'Enhance Slot 3 Fighter. Deal extra damage equal to 4% of MAX HP to all enemies hit when releasing ULT (Except Counterattack & Chase Attack).',
        imageUrl: './images/orochi-power/beast-2.png',
      },
      {
        id: 'beast-3',
        tier: 2,
        side: 'left',
        codeEn: 'Beast·III',
        nameVi: 'Bản năng · Giảm',
        shortBuff: 'Bị đánh: Cả hàng ngang +5% Kháng ST (1 lượt)',
        descVi: 'Cường hóa võ sĩ vị trí số 3: Khi bị đánh, giúp cả hàng ngang tăng 5% tỉ lệ kháng sát thương trong 1 lượt.',
        descEn: 'Enhance Slot 3 Fighter. Increase 5% Res rate to current row when been attacked for 1 round.',
        imageUrl: './images/orochi-power/beast-3.png',
      },
      {
        id: 'beast-4',
        tier: 2,
        side: 'right',
        codeEn: 'Beast·IV',
        nameVi: 'Bản năng · Tăng',
        shortBuff: 'Bị đánh: Cả hàng ngang +5% Cường hóa ST (1 lượt)',
        descVi: 'Cường hóa võ sĩ vị trí số 3: Khi bị đánh, giúp cả hàng ngang tăng 5% tỉ lệ cường hóa sát thương trong 1 lượt.',
        descEn: 'Enhance Slot 3 Fighter. Increase 5% DMG to current row when been attacked for 1 round.',
        imageUrl: './images/orochi-power/beast-4.png',
      },
      {
        id: 'beast-5',
        tier: 3,
        side: 'left',
        codeEn: 'Beast·V',
        nameVi: 'Biến đổi · Bản năng',
        shortBuff: '+16% Lực đỡ đòn · Gấp đôi Bản năng / hồi 10% HP đã mất',
        descVi: 'Cường hóa võ sĩ vị trí số 3: Khi vào trận, vĩnh viễn tăng 16% lực đỡ đòn. Tỉ lệ cường hóa ST hoặc kháng ST "Bản năng" gấp đôi; nếu đã có buff này thì chuyển thành giúp đồng đội thấp máu hơn hồi 10% HP đã mất.',
        descEn: 'Enhance Slot 3 Fighter. Permanently increase 16% Block power when debut. The DMG or Res rate provided by "Instinct" is doubled; if already active, heals lower-HP ally for 10% lost HP.',
        imageUrl: './images/orochi-power/beast-5.png',
      },
      {
        id: 'beast-6',
        tier: 3,
        side: 'right',
        codeEn: 'Beast·VI',
        nameVi: 'Biến đổi · Cuồng dã',
        shortBuff: '+10% HP tối đa · Gấp đôi ST Cuồng dã trên mọi đòn đánh',
        descVi: 'Cường hóa võ sĩ vị trí số 3: Khi vào trận, vĩnh viễn tăng 10% HP tối đa. Sát thương thêm "Cuồng dã" gấp đôi và đổi thành tất cả đòn tấn công (trừ phản công & truy kích) đều kích hoạt.',
        descEn: 'Enhance Slot 3 Fighter. Permanently increase 10% MAX HP when debut. Extra damage of "Wild" is doubled and triggers on all attacks (except Counterattack & Chase).',
        imageUrl: './images/orochi-power/beast-6.png',
      },
    ],
  },
  {
    id: 'wind',
    order: 4,
    nameVi: 'Phong',
    nameEn: 'Wind',
    slotIndex: 3,
    targetLabel: 'Ô số 4 (Hàng sau 1)',
    roleHint: 'Hồi nộ đồng đội, hóa giải khống chế/debuff, tăng hồi nộ & miễn khống',
    unlockCondition: 'Địa 150 + Nha 150 + Thú 240 (tổng 4 viên đỏ)',
    orbBonus: 'Ô 4 tăng cấp: Thủ + Công · Thức tỉnh: Tỉ lệ chặn đỡ đòn',
    accentText: 'text-sky-300',
    accentBg: 'bg-sky-500/15',
    accentBorder: 'border-sky-400/40',
    accentGlow: 'shadow-[0_0_24px_-10px_rgba(56,189,248,0.55)]',
    talents: [
      {
        id: 'wind-1',
        tier: 1,
        side: 'left',
        codeEn: 'Wind·I',
        nameVi: 'Vết gió · Chậm',
        shortBuff: 'Tung TK: Hồi 150 nộ cho đồng đội nhiều nộ nhất (3 lượt/lần)',
        descVi: 'Cường hóa võ sĩ vị trí số 4: Khi tung tuyệt kĩ, giúp đồng đội nộ cao nhất (trừ người đầy nộ) hồi 150 nộ, mỗi 3 lượt kích hoạt 1 lần.',
        descEn: 'Enhance Slot 4 Fighter. Restore 150 rage for the fighter with the highest rage value (Except full rage) when release ULT, once every 3 rounds.',
        imageUrl: './images/orochi-power/wind-1.png',
      },
      {
        id: 'wind-2',
        tier: 1,
        side: 'right',
        codeEn: 'Wind·II',
        nameVi: 'Vết gió · Nhanh',
        shortBuff: 'Tung TK: Hồi 100 nộ cho 1 võ sĩ cùng cột dọc (Ô 1, 3 lượt/lần)',
        descVi: 'Cường hóa võ sĩ vị trí số 4: Khi tung tuyệt kĩ, hồi 100 nộ cho 1 võ sĩ đứng cùng cột dọc trước–sau (tức vị trí số 1 trước mặt), mỗi 3 lượt kích hoạt 1 lần.',
        descEn: 'Enhance Slot 4 Fighter. Restore 100 rage for the fighter on the same row when release ULT, once every 3 rounds.',
        imageUrl: './images/orochi-power/wind-2.png',
        serverNote: 'Bản EN ghi "the fighter on the same row" (số ít) = 1 võ sĩ cùng cột dọc (Ô 1 trước mặt Ô 4), không phải cả 3 người hàng sau.',
      },
      {
        id: 'wind-3',
        tier: 2,
        side: 'left',
        codeEn: 'Wind·III',
        nameVi: 'Gió thoảng · Hẹp',
        shortBuff: 'Tung TK: Giải debuff 1 đồng đội (ưu tiên bị khống chế)',
        descVi: 'Cường hóa võ sĩ vị trí số 4: Khi tung tuyệt kĩ, hóa giải trạng thái xấu cho 1 đồng đội ngẫu nhiên (ưu tiên người bị khống chế), mỗi 3 lượt kích hoạt 1 lần.',
        descEn: "Enhance Slot 4 Fighter. Dispel fighter's debuff status randomly (Priority on Controlled Fighter), once every 3 rounds.",
        imageUrl: './images/orochi-power/wind-3.png',
      },
      {
        id: 'wind-4',
        tier: 2,
        side: 'right',
        codeEn: 'Wind·IV',
        nameVi: 'Gió thoảng · Rộng',
        shortBuff: 'Tung TK: Giải debuff võ sĩ cùng cột dọc (Ô 1 & Ô 4, 3 lượt/lần)',
        descVi: 'Cường hóa võ sĩ vị trí số 4: Khi tung tuyệt kĩ, hóa giải trạng thái xấu cho võ sĩ cùng cột dọc trước–sau (Ô 1 & Ô 4), mỗi 3 lượt kích hoạt 1 lần.',
        descEn: "Enhance Slot 4 Fighter. Dispel fighter's debuff status on the same row, once every 3 rounds.",
        imageUrl: './images/orochi-power/wind-4.png',
        serverNote: 'Cụm "on the same row" trong bản EN ứng với cùng cột dọc (Ô 1 & Ô 4).',
      },
      {
        id: 'wind-5',
        tier: 3,
        side: 'left',
        codeEn: 'Wind·V',
        nameVi: 'Biến đổi · Vết gió',
        shortBuff: '+10% Tốc độ hồi nộ · Vết gió còn 2 lượt/lần + tự hồi 100 nộ',
        descVi: 'Cường hóa võ sĩ vị trí số 4: Khi vào trận, vĩnh viễn tăng 10% tốc độ hồi nộ. Hiệu quả "Vết gió" đổi thành mỗi 2 lượt kích hoạt 1 lần và mỗi lần hồi thêm cho bản thân 100 nộ.',
        descEn: 'Enhance Slot 4 Fighter. Permanently increase 10% rage regen when debut. "Wind Mark" triggers once every 2 rounds and restores 100 extra rage to self.',
        imageUrl: './images/orochi-power/wind-5.png',
      },
      {
        id: 'wind-6',
        tier: 3,
        side: 'right',
        codeEn: 'Wind·VI',
        nameVi: 'Biến đổi · Gió thoảng',
        shortBuff: '+40% Miễn khống chế · Gió thoảng còn 2 lượt/lần + hồi 20% HP',
        descVi: 'Cường hóa võ sĩ vị trí số 4: Khi vào trận, vĩnh viễn tăng 40% tỉ lệ miễn khống chế (bản Global; 98qvtw ghi 40% kháng ST). Hiệu quả "Gió thoảng" còn mỗi 2 lượt/lần và hồi 20% HP tối đa cho mục tiêu (giảm nửa nếu dùng Gió thoảng · Rộng).',
        descEn: 'Enhance Slot 4 Fighter. Permanently increase 40% Control-free rate when debut. "Breeze" triggers once every 2 rounds and heals affected target for 20% Max HP (halved for Wide).',
        imageUrl: './images/orochi-power/wind-6.png',
        serverNote: 'Bản Global tăng 40% Control-free rate (Miễn khống chế) đúng như ảnh trong game.',
      },
    ],
  },
  {
    id: 'thunder',
    order: 5,
    nameVi: 'Lôi',
    nameEn: 'Thunder',
    slotIndex: 4,
    targetLabel: 'Ô số 5 (Hàng sau 2)',
    roleHint: 'Hút nộ địch, gây Tê liệt / Choáng, tăng ST tuyệt kĩ & tỉ lệ khống chế',
    unlockCondition: 'Địa 150 + Nha 150 + Thú 240 + Phong 240 (tổng 6 viên đỏ)',
    orbBonus: 'Ô 5 tăng cấp: HP + Thủ · Thức tỉnh: Tỉ lệ kháng sát thương',
    accentText: 'text-violet-300',
    accentBg: 'bg-violet-500/15',
    accentBorder: 'border-violet-400/40',
    accentGlow: 'shadow-[0_0_24px_-10px_rgba(167,139,250,0.55)]',
    talents: [
      {
        id: 'thunder-1',
        tier: 1,
        side: 'left',
        codeEn: 'Thunder·I',
        nameVi: 'Nộ lôi · Đoán',
        shortBuff: 'Tung TK: Giảm 300 nộ 1 địch ngẫu nhiên (2 lượt/lần)',
        descVi: 'Cường hóa võ sĩ vị trí số 5: Tung tuyệt kĩ sẽ giảm 300 nộ của 1 kẻ địch ngẫu nhiên đánh trúng, mỗi 2 lượt kích hoạt 1 lần.',
        descEn: 'Enhance Slot 5 Fighter. Reduce 300 rage of one hit fighter randomly when release ULT, once every 2 rounds.',
        imageUrl: './images/orochi-power/thunder-1.png',
      },
      {
        id: 'thunder-2',
        tier: 1,
        side: 'right',
        codeEn: 'Thunder·II',
        nameVi: 'Nộ lôi · Chuẩn',
        shortBuff: 'Tung TK: Giảm 300 nộ địch nhiều nộ nhất (2 lượt/lần)',
        descVi: 'Cường hóa võ sĩ vị trí số 5: Tung tuyệt kĩ sẽ giảm 300 nộ (bản Global; 98qvtw ghi 200 nộ) của kẻ địch nhiều nộ nhất đánh trúng, mỗi 2 lượt kích hoạt 1 lần.',
        descEn: 'Enhance Slot 5 Fighter. Reduce 300 rage of hit fighter with highest rage value when release ULT, once every 2 rounds.',
        imageUrl: './images/orochi-power/thunder-2.png',
        serverNote: 'Bản Global giảm tới 300 nộ đúng như ảnh trong game (98qvtw ghi 200).',
      },
      {
        id: 'thunder-3',
        tier: 2,
        side: 'left',
        codeEn: 'Thunder·III',
        nameVi: 'Lôi bạo · Tê',
        shortBuff: 'Tung TK: Gây Tê liệt 1 địch ngẫu nhiên (2 lượt/lần)',
        descVi: 'Cường hóa võ sĩ vị trí số 5: Tung tuyệt kĩ sẽ gây Tê liệt lên 1 kẻ địch ngẫu nhiên đánh trúng, mỗi 2 lượt kích hoạt 1 lần.',
        descEn: 'Enhance Slot 5 Fighter. Paralyze one random fighter that gets hit when release ULT, once every 2 rounds.',
        imageUrl: './images/orochi-power/thunder-3.png',
      },
      {
        id: 'thunder-4',
        tier: 2,
        side: 'right',
        codeEn: 'Thunder·IV',
        nameVi: 'Lôi bạo · Choáng',
        shortBuff: 'Tung TK: Gây Choáng 1 địch ngẫu nhiên (2 lượt/lần)',
        descVi: 'Cường hóa võ sĩ vị trí số 5: Tung tuyệt kĩ sẽ gây Choáng lên 1 kẻ địch ngẫu nhiên đánh trúng, mỗi 2 lượt kích hoạt 1 lần.',
        descEn: 'Enhance Slot 5 Fighter. Stun one random fighter that gets hit when release ULT, once every 2 rounds.',
        imageUrl: './images/orochi-power/thunder-4.png',
      },
      {
        id: 'thunder-5',
        tier: 3,
        side: 'left',
        codeEn: 'Thunder·V',
        nameVi: 'Biến đổi · Nộ lôi',
        shortBuff: '+16% ST Tuyệt kĩ · Nộ lôi kích mỗi lượt (-30% hồi nộ nếu hụt)',
        descVi: 'Cường hóa võ sĩ vị trí số 5: Khi vào trận, vĩnh viễn tăng 16% sát thương tuyệt kĩ. "Nộ lôi" kích hoạt mỗi lượt 1 lần; nếu không giảm được nộ mục tiêu thì giảm 30% tốc độ hồi nộ trong 1 lượt (không thể hóa giải).',
        descEn: 'Enhance Slot 5 Fighter. Permanently increase 16% ULT DMG when debut. "Furious Thunder" triggers once per round; if rage reduction fails, reduces target rage regen by 30% for 1 round.',
        imageUrl: './images/orochi-power/thunder-5.png',
      },
      {
        id: 'thunder-6',
        tier: 3,
        side: 'right',
        codeEn: 'Thunder·VI',
        nameVi: 'Biến đổi · Lôi bạo',
        shortBuff: '+32% Tỉ lệ khống chế · Lôi bạo mỗi lượt (-50% ST nếu hụt)',
        descVi: 'Cường hóa võ sĩ vị trí số 5: Khi vào trận, vĩnh viễn tăng 32% tỉ lệ khống chế. "Lôi bạo" kích hoạt mỗi lượt 1 lần; nếu không gây được khống chế thì giảm mục tiêu 50% tỉ lệ cường hóa sát thương 1 lượt (không thể hóa giải).',
        descEn: 'Enhance Slot 5 Fighter. Permanently increase 32% Control Rate when debut. "Thunderstorm" triggers once per round; if control fails, reduces target DMG rate by 50% for 1 round.',
        imageUrl: './images/orochi-power/thunder-6.png',
      },
    ],
  },
  {
    id: 'flame',
    order: 6,
    nameVi: 'Viêm',
    nameEn: 'Flame',
    slotIndex: 5,
    targetLabel: 'Ô số 6 (Hàng sau 3)',
    roleHint: 'Chủ lực dồn sát thương: Thiêu đốt % HP tối đa, trừ nộ kéo dài, +ST & Chí mạng',
    unlockCondition: 'Địa 150 + Nha 150 + Thú 240 + Phong 240 + Lôi 330 (tổng 9 viên đỏ)',
    orbBonus: 'Ô 6 tăng cấp: Công + HP · Thức tỉnh: Tỉ lệ cường hóa sát thương',
    accentText: 'text-rose-300',
    accentBg: 'bg-rose-500/15',
    accentBorder: 'border-rose-400/40',
    accentGlow: 'shadow-[0_0_24px_-10px_rgba(244,63,94,0.55)]',
    talents: [
      {
        id: 'flame-1',
        tier: 1,
        side: 'left',
        codeEn: 'Flame·I',
        nameVi: 'Thần viêm · Lịch',
        shortBuff: 'Tung TK: Gắn Lửa thần đốt 8% HP tối đa (1 lượt, không giải)',
        descVi: 'Cường hóa võ sĩ vị trí số 6: Tung tuyệt kĩ gắn "Lửa thần" lên 1 kẻ địch đánh trúng, gây sát thương kéo dài bằng 8% giới hạn HP, không thể hóa giải, duy trì 1 lượt (1 lần/lượt).',
        descEn: 'Enhance Slot 6 Fighter. Add "God\'s Flame" to a random hit enemy when release ULT, causing continuous damage of 8% MAX HP, unable to dispel, lasts 1 round (1 time/round).',
        imageUrl: './images/orochi-power/flame-1.png',
      },
      {
        id: 'flame-2',
        tier: 1,
        side: 'right',
        codeEn: 'Flame·II',
        nameVi: 'Thần viêm · Huy',
        shortBuff: 'Tung TK: Lửa thần đốt 2% HP + hồi 4% HP đã mất cho bản thân',
        descVi: 'Cường hóa võ sĩ vị trí số 6: Tung tuyệt kĩ gắn "Lửa thần" lên 1 kẻ địch đánh trúng, đốt 2% HP tối đa và mỗi khi mục tiêu hành động giúp bản thân hồi 4% HP đã mất, không thể hóa giải, 1 lượt (1 lần/lượt).',
        descEn: 'Enhance Slot 6 Fighter. Add "God\'s Flame" to a random hit enemy: 2% MAX HP DoT and restore 4% lost HP for self when target acts, unable to dispel, 1 round.',
        imageUrl: './images/orochi-power/flame-2.png',
      },
      {
        id: 'flame-3',
        tier: 2,
        side: 'left',
        codeEn: 'Flame·III',
        nameVi: 'Hồn ấn · Ngắn',
        shortBuff: 'Tung TK: Dấu ấn linh hồn giảm 100 nộ kéo dài (1 lượt)',
        descVi: 'Cường hóa võ sĩ vị trí số 6: Tung tuyệt kĩ gắn "Dấu ấn linh hồn" lên 1 kẻ địch đánh trúng, gây giảm 100 nộ kéo dài trong 1 lượt (1 lần/lượt).',
        descEn: 'Enhance Slot 6 Fighter. Add "Soul Imprint" to a random hit enemy when release ULT, causing continuous rage reduction by 100 for 1 round (1 time/round).',
        imageUrl: './images/orochi-power/flame-3.png',
      },
      {
        id: 'flame-4',
        tier: 2,
        side: 'right',
        codeEn: 'Flame·IV',
        nameVi: 'Hồn ấn · Dài',
        shortBuff: 'Tung TK: Dấu ấn linh hồn giảm 70 nộ kéo dài (2 lượt)',
        descVi: 'Cường hóa võ sĩ vị trí số 6: Tung tuyệt kĩ gắn "Dấu ấn linh hồn" lên 1 kẻ địch đánh trúng, gây giảm 70 nộ kéo dài trong 2 lượt (1 lần/lượt).',
        descEn: 'Enhance Slot 6 Fighter. Add "Soul Imprint" to a random hit enemy when release ULT, causing continuous rage reduction by 70 for 2 rounds (1 time/round).',
        imageUrl: './images/orochi-power/flame-4.png',
      },
      {
        id: 'flame-5',
        tier: 3,
        side: 'left',
        codeEn: 'Flame·V',
        nameVi: 'Biến đổi · Thần viêm',
        shortBuff: '+20% Cường hóa ST · Lửa thần 2 lượt, gấp đôi ST/hồi, -30% hồi máu địch',
        descVi: 'Cường hóa võ sĩ vị trí số 6: Khi vào trận, vĩnh viễn tăng 20% tỉ lệ cường hóa sát thương. "Lửa thần" kéo dài 2 lượt, sát thương và hồi phục gấp đôi, đồng thời giảm 30% lượng hồi máu của mục tiêu.',
        descEn: 'Enhance Slot 6 Fighter. Permanently increase 20% DMG when debut. "God\'s Flame" lasts 2 rounds, doubles DoT & healing, and reduces target healing by 30%.',
        imageUrl: './images/orochi-power/flame-5.png',
      },
      {
        id: 'flame-6',
        tier: 3,
        side: 'right',
        codeEn: 'Flame·VI',
        nameVi: 'Biến đổi · Hồn ấn',
        shortBuff: '+16% Lực chí mạng · Gấp đôi trừ nộ Hồn ấn (+trừ 200 nộ khi bị giải)',
        descVi: 'Cường hóa võ sĩ vị trí số 6: Khi vào trận, vĩnh viễn tăng 16% lực chí mạng. Lượng nộ giảm từ "Dấu ấn linh hồn" gấp đôi, và khi bị hóa giải lập tức giảm mục tiêu 200 nộ.',
        descEn: 'Enhance Slot 6 Fighter. Permanently increase 16% CRIT power when debut. "Soul Imprint" rage reduction is doubled, and immediately reduces target rage by 200 when dispelled.',
        imageUrl: './images/orochi-power/flame-6.png',
      },
    ],
  },
  {
    id: 'dark',
    order: 7,
    nameVi: 'Ám',
    nameEn: 'Dark',
    slotIndex: null,
    targetLabel: 'Toàn đội (Hàng trước & Hàng sau)',
    roleHint: 'Hồi máu khẩn cấp & cân bằng Công/Thủ cho Hàng trước (Ô 1–3) và Hàng sau (Ô 4–6)',
    unlockCondition: 'Địa 150 + Nha 150 + Thú 240 + Phong 240 + Lôi 330 + Viêm 330 (tổng 12 viên đỏ)',
    orbBonus: 'Áp dụng cho toàn đội hình (có hiệu lực cả trong Võ đài)',
    accentText: 'text-fuchsia-300',
    accentBg: 'bg-fuchsia-500/15',
    accentBorder: 'border-fuchsia-400/40',
    accentGlow: 'shadow-[0_0_24px_-10px_rgba(217,70,239,0.55)]',
    talents: [
      {
        id: 'dark-1',
        tier: 1,
        side: 'left',
        codeEn: 'Dark·I',
        nameVi: 'Ám trị · Cao',
        shortBuff: 'Đồng đội HP <60%: Hồi 20% HP (bỏ qua giảm hồi, 2 lượt/lần)',
        descVi: 'Khi phe ta có mục tiêu tỉ lệ HP thấp hơn 60%, giúp người đó hồi 20% HP (không bị tăng/giảm hồi máu ảnh hưởng), mỗi 2 lượt kích hoạt 1 lần.',
        descEn: "When a target's HP ratio is lower than 60%, restore 20% HP (unaffected by healing up/down), once every 2 rounds.",
        imageUrl: './images/orochi-power/dark-1.png',
      },
      {
        id: 'dark-2',
        tier: 1,
        side: 'right',
        codeEn: 'Dark·II',
        nameVi: 'Ám trị · Thấp',
        shortBuff: 'Đồng đội HP <30%: Hồi 20% HP (bỏ qua giảm hồi, 2 lượt/lần)',
        descVi: 'Khi phe ta có mục tiêu tỉ lệ HP thấp hơn 30%, giúp người đó hồi 20% HP (không bị tăng/giảm hồi máu ảnh hưởng), mỗi 2 lượt kích hoạt 1 lần.',
        descEn: "When a target's HP ratio is lower than 30%, restore 20% HP (unaffected by healing up/down), once every 2 rounds.",
        imageUrl: './images/orochi-power/dark-2.png',
      },
      {
        id: 'dark-3',
        tier: 2,
        side: 'left',
        codeEn: 'Dark·III',
        nameVi: 'Vẹn toàn · Công',
        shortBuff: 'Hàng trước (Ô 1–3) nếu ST < Kháng ST: +15% Cường hóa ST',
        descVi: 'Khi vào trận, võ sĩ hàng trước phe ta có tỉ lệ cường hóa sát thương thấp hơn tỉ lệ kháng sát thương sẽ vĩnh viễn tăng 15% tỉ lệ cường hóa sát thương.',
        descEn: 'Increase 15% DMG for front row fighters whose DMG rate is lower than Res rate when debut.',
        imageUrl: './images/orochi-power/dark-3.png',
      },
      {
        id: 'dark-4',
        tier: 2,
        side: 'right',
        codeEn: 'Dark·IV',
        nameVi: 'Vẹn toàn · Thủ',
        shortBuff: 'Hàng sau (Ô 4–6) nếu Kháng ST < ST: +15% Kháng ST',
        descVi: 'Khi vào trận, võ sĩ hàng sau phe ta có tỉ lệ kháng sát thương thấp hơn tỉ lệ cường hóa sát thương sẽ vĩnh viễn tăng 15% tỉ lệ kháng sát thương.',
        descEn: 'Increase 15% Res rate for back row fighters whose Res rate is lower than DMG rate when debut.',
        imageUrl: './images/orochi-power/dark-4.png',
      },
      {
        id: 'dark-5',
        tier: 3,
        side: 'left',
        codeEn: 'Dark·V',
        nameVi: 'Biến đổi · Vẹn toàn',
        shortBuff: 'Gấp đôi Vẹn toàn (+30%) + cộng thêm 15% nếu vẫn thấp hơn',
        descVi: 'Khi vào trận, tỉ lệ cường hóa ST hoặc kháng ST từ "Vẹn toàn" gấp đôi; sau khi có hiệu lực, hàng trước vẫn có ST < Kháng ST tăng thêm 15% ST, hàng sau vẫn có Kháng ST < ST tăng thêm 15% Kháng ST (cộng dồn).',
        descEn: 'The DMG or Res rate provided by "Both" is doubled when debut; if still lower after taking effect, grants an extra stackable +15% DMG (front row) / +15% Res (back row).',
        imageUrl: './images/orochi-power/dark-5.png',
      },
      {
        id: 'dark-6',
        tier: 3,
        side: 'right',
        codeEn: 'Dark·VI',
        nameVi: 'Biến đổi · Ám trị',
        shortBuff: 'Gấp đôi hồi máu Ám trị (40%), mỗi lượt 1 lần +15% Siêu kháng ST',
        descVi: 'Lượng HP hồi gấp đôi khi kích hoạt "Ám trị", đổi thành mỗi lượt kích hoạt 1 lần, và giúp mục tiêu nhận hồi phục tăng 15% siêu kháng sát thương trong 1 lượt.',
        descEn: '"Secret Heal" HP regen is doubled, triggers once per round, and grants target +15% DMG Res for 1 round.',
        imageUrl: './images/orochi-power/dark-6.png',
      },
    ],
  },
  {
    id: 'death',
    order: 8,
    nameVi: 'Tử',
    nameEn: 'Death',
    slotIndex: null,
    targetLabel: 'Toàn đội (Phục thù & Trảm sát)',
    roleHint: 'Hồi máu toàn đội khi có đồng đội tử vong + Trảm sát "Lưỡi liềm toái hồn" bỏ qua kháng tử',
    unlockCondition: 'Đạt mốc 6 vòng đầu + Ám đạt 1320 điểm (tổng 18 viên đỏ & 72 Đá xúc tác)',
    orbBonus: 'Cảnh giới cuối cùng — có hiệu lực cả trong Võ đài',
    accentText: 'text-red-400',
    accentBg: 'bg-red-500/15',
    accentBorder: 'border-red-500/40',
    accentGlow: 'shadow-[0_0_24px_-10px_rgba(239,68,68,0.55)]',
    talents: [
      {
        id: 'death-1',
        tier: 1,
        side: 'left',
        codeEn: 'Death·I',
        nameVi: 'Phục thù · Tử',
        shortBuff: 'Đồng đội chết: Hồi 35% HP toàn đội + 8% Siêu ST (1 lượt)',
        descVi: 'Khi võ sĩ phe ta tử vong, kích hoạt "Sức mạnh tử thi": hồi 35% HP tối đa cho đồng đội còn lại và tăng 8% siêu cường hóa sát thương (1 lượt), mỗi 7 lượt 1 lần.',
        descEn: 'Trigger "Power Of The Dead" when own fighter dies: Restore 35% MAX HP for remaining allies and +8% DMG power (1 round), once every 7 rounds.',
        imageUrl: './images/orochi-power/death-1.png',
      },
      {
        id: 'death-2',
        tier: 1,
        side: 'right',
        codeEn: 'Death·II',
        nameVi: 'Phục thù · Sinh',
        shortBuff: 'Đồng đội chết: Hồi 35% HP toàn đội + 8% Siêu kháng ST (1 lượt)',
        descVi: 'Khi võ sĩ phe ta tử vong, kích hoạt "Sức mạnh tử thi": hồi 35% HP tối đa cho đồng đội còn lại và tăng 8% siêu kháng sát thương (1 lượt), mỗi 7 lượt 1 lần.',
        descEn: 'Trigger "Power Of The Dead" when own fighter dies: Restore 35% MAX HP for remaining allies and +8% DMG Res (1 round), once every 7 rounds.',
        imageUrl: './images/orochi-power/death-2.png',
      },
      {
        id: 'death-3',
        tier: 2,
        side: 'left',
        codeEn: 'Death·III',
        nameVi: 'Toái hồn · Cuối',
        shortBuff: 'Địch còn ≤10% HP: Trảm sát bỏ qua kháng tử (CD 8 lượt, mở trận 3 lượt)',
        descVi: 'Đòn đánh của phe ta khiến địch giảm còn ≤10% HP nhưng chưa chết sẽ lập tức dùng "Lưỡi liềm toái hồn" trảm sát (bỏ qua kháng tử, không thể hồi sinh; không tác dụng lên Boss/quái), hồi chiêu 8 lượt (mở trận 3 lượt).',
        descEn: 'If own attack drops enemy below 10% HP without killing, immediately execute "Soulbreaker Scythe" (ignores death res, no revive; N/A to Boss), CD 8 rounds (3 rounds initial).',
        imageUrl: './images/orochi-power/death-3.png',
      },
      {
        id: 'death-4',
        tier: 2,
        side: 'right',
        codeEn: 'Death·IV',
        nameVi: 'Toái hồn · Kế',
        shortBuff: 'Địch còn ≤10% HP: Trảm sát bỏ qua kháng tử (CD 5 lượt, mở trận 5 lượt)',
        descVi: 'Đòn đánh của phe ta khiến địch giảm còn ≤10% HP nhưng chưa chết sẽ lập tức dùng "Lưỡi liềm toái hồn" trảm sát (bỏ qua kháng tử, không thể hồi sinh; không tác dụng lên Boss/quái), hồi chiêu 5 lượt (mở trận 5 lượt).',
        descEn: 'If own attack drops enemy below 10% HP without killing, immediately execute "Soulbreaker Scythe" (ignores death res, no revive; N/A to Boss), CD 5 rounds (5 rounds initial).',
        imageUrl: './images/orochi-power/death-4.png',
      },
      {
        id: 'death-5',
        tier: 3,
        side: 'left',
        codeEn: 'Death·V',
        nameVi: 'Biến đổi · Phục thù',
        shortBuff: 'Gấp đôi Sức mạnh tử thi + cộng dồn +8% ST & +4% Kháng ST vô hạn',
        descVi: 'Hồi phục và buff từ "Sức mạnh tử thi" gấp đôi; mỗi lần đồng đội chết chưa kích hoạt sẽ giảm CD 1 lượt; trong thời gian buff, mỗi đồng đội chết hồi tổng 100% HP tối đa (chia đều) và tăng thêm 8% ST + 4% Kháng ST cộng dồn vô hạn tới khi chết.',
        descEn: 'Doubles "Power Of The Dead" heal & DMG/Res buff; non-trigger deaths reduce CD by 1 round; deaths during buff heal 100% Max HP shared & grant infinitely stacking +8% DMG and +4% Res.',
        imageUrl: './images/orochi-power/death-5.png',
      },
      {
        id: 'death-6',
        tier: 3,
        side: 'right',
        codeEn: 'Death·VI',
        nameVi: 'Biến đổi · Toái hồn',
        shortBuff: 'Mỗi mạng hạ gục giảm 1 lượt CD Toái hồn + tăng thêm +10% ngưỡng HP trảm sát',
        descVi: 'Phe ta mỗi lần hạ gục mà không kích hoạt "Lưỡi liềm toái hồn" sẽ giảm thời gian hồi chiêu 1 lượt, đồng thời tăng thêm 10% ngưỡng HP kích hoạt cho lần trảm sát tiếp theo.',
        descEn: 'Every kill that does not trigger "Soulbreaker Scythe" reduces its cooldown by 1 round and increases the HP trigger threshold by 10% for the next execution.',
        imageUrl: './images/orochi-power/death-6.png',
      },
    ],
  },
];

export const OROCHI_BY_SLOT: Record<number, OrochiElement> = {
  0: OROCHI_ELEMENTS[0],
  1: OROCHI_ELEMENTS[1],
  2: OROCHI_ELEMENTS[2],
  3: OROCHI_ELEMENTS[3],
  4: OROCHI_ELEMENTS[4],
  5: OROCHI_ELEMENTS[5],
};

export const DEFAULT_OROCHI_BUILD: OrochiBuild = {
  earth: { t1: 'left', t2: 'right', t3: 'right' },
  tooth: { t1: 'right', t2: 'left', t3: 'left' },
  beast: { t1: 'right', t2: 'left', t3: 'left' },
  wind: { t1: 'left', t2: 'left', t3: 'right' },
  thunder: { t1: 'right', t2: 'right', t3: 'right' },
  flame: { t1: 'left', t2: 'left', t3: 'left' },
  dark: { t1: 'left', t2: 'left', t3: 'right' },
  death: { t1: 'left', t2: 'right', t3: 'right' },
};

export function loadOrochiBuild(): OrochiBuild {
  try {
    const raw = localStorage.getItem(OROCHI_BUILD_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_OROCHI_BUILD);
    const parsed = JSON.parse(raw) as Partial<OrochiBuild>;
    const next = structuredClone(DEFAULT_OROCHI_BUILD);
    for (const el of OROCHI_ELEMENTS) {
      const saved = parsed[el.id];
      if (saved && saved.t1 && saved.t2 && saved.t3) {
        next[el.id] = { t1: saved.t1, t2: saved.t2, t3: saved.t3 };
      }
    }
    return next;
  } catch {
    return structuredClone(DEFAULT_OROCHI_BUILD);
  }
}

export function saveOrochiBuild(build: OrochiBuild, options?: { silent?: boolean }): void {
  try {
    localStorage.setItem(OROCHI_BUILD_STORAGE_KEY, JSON.stringify(build));
    if (!options?.silent && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('kof98:local-data-changed'));
    }
  } catch {
    /* ignore storage quota */
  }
}

export function getActiveTalents(element: OrochiElement, build: OrochiBuild): OrochiTalent[] {
  const cfg = build[element.id];
  return element.talents.filter((t) => {
    const choice = t.tier === 1 ? cfg.t1 : t.tier === 2 ? cfg.t2 : cfg.t3;
    return choice === 'both' || choice === t.side;
  });
}
