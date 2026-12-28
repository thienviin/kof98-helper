import type { FighterSkill } from '../types';

export interface SkillSummary {
  isLong: boolean;
  tags: string[];
  bullets: string[];
}

const KEYWORD_RULES: { label: string; re: RegExp }[] = [
  { label: 'Toàn thể', re: /toàn thể phe địch|toàn bộ phe địch/i },
  { label: '1 hàng', re: /một hàng|1 hàng|hàng ngang/i },
  { label: '1 cột', re: /một cột|1 cột|hàng dọc/i },
  { label: '1 địch', re: /một địch|1 địch|1 kẻ địch/i },
  { label: 'Hàng trước', re: /hàng trước/i },
  { label: 'Hàng sau', re: /hàng sau/i },
  { label: 'Hoá đá', re: /hoá đá|hóa đá/i },
  { label: 'Choáng', re: /choáng/i },
  { label: 'Đóng băng', re: /đóng băng/i },
  { label: 'Tê liệt', re: /tê liệt/i },
  { label: 'Câm lặng', re: /câm lặng/i },
  { label: 'Phá giáp', re: /phá giáp/i },
  { label: 'Hồi nộ', re: /hồi\s+(đầy\s+)?nộ|nhận thêm nộ|\d+\s*nộ/i },
  { label: 'Trừ nộ', re: /giảm\s+\d+\s*nộ|hút nộ|áp chế nộ|cấm hồi nộ/i },
  { label: 'Hồi HP', re: /hồi\s+(bản thân\s+|toàn bộ\s+)?\d+%\s*hp|lượng chữa trị/i },
  { label: 'Khoá HP', re: /khoá hp|khóa hp/i },
  { label: 'Khiên chắn', re: /khiên|hộ thuẫn|tường đá/i },
  { label: 'Hồi sinh', re: /hồi sinh/i },
  { label: 'Hoá giải', re: /hoá giải|hóa giải|thanh tẩy/i },
  { label: 'Miễn dịch', re: /miễn dịch|miễn khống/i },
  { label: 'Truy kích', re: /truy kích/i },
  { label: 'Phản công', re: /phản công|phản kích|phản đòn/i },
  { label: 'Chí mạng', re: /chí mạng/i },
  { label: 'Hào quang suy yếu', re: /hào quang suy yếu/i },
  { label: 'Hoán chuyển', re: /hoán chuyển|nghịch chuyển|kết thúc lượt/i },
  { label: 'Sát thương duy trì', re: /đốt cháy|chảy máu|trúng độc|sát thương duy trì/i },
  { label: 'Ẩn thân', re: /ẩn thân|không thể bị chọn/i },
];

function shortenClause(raw: string): string {
  // Remove nested parenthetical explanations to keep summary crisp
  let s = raw
    .replace(/\([^()]{18,}\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[-•*\d.)\s]+/, '')
    .trim();

  // Take up to first semicolon or clause if very long
  if (s.length > 125) {
    const parts = s.split(/[;。]/).map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1 && parts[0].length >= 28) {
      s = parts[0];
    }
  }
  if (s.length > 130) {
    s = s.slice(0, 127).replace(/\s+\S*$/, '') + '...';
  }
  return s;
}

export function summarizeSkill(skill: FighterSkill): SkillSummary {
  const fullText = skill.effects.join(' ');
  const isLong = fullText.length > 190 || skill.effects.length >= 3;

  const tags: string[] = [];
  for (const rule of KEYWORD_RULES) {
    if (rule.re.test(fullText)) {
      tags.push(rule.label);
      if (tags.length >= 6) break;
    }
  }

  // Pick up to 4 concise bullets
  const bullets: string[] = [];
  for (const eff of skill.effects) {
    const short = shortenClause(eff);
    if (!short) continue;
    bullets.push(short);
    if (bullets.length >= 4) break;
  }

  return { isLong, tags, bullets };
}
