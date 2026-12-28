import type { Fighter, FighterRole, Striker } from '../types';

export function normalizeStr(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const PARTNER_ALIASES: Record<string, string> = {
  'athena 2002um': 'athena 2002 um',
  'robert 2002um': 'robert 2002 um',
  'terrry': 'terry',
  'clark nhanh manh': 'clark manh bao',
  'geese nam tran': 'geese nam tran ba vuong',
  'clone zero': 'zero',
};

export function matchesPartnerName(partnerName: string, fighterName: string): boolean {
  const rawP = normalizeStr(partnerName);
  const p = PARTNER_ALIASES[rawP] || rawP;
  const f = normalizeStr(fighterName);
  if (!p || !f) return false;
  if (p === f) return true;
  const pWords = p.split(' ');
  const fWords = f.split(' ');
  if (pWords.length === 1 && pWords[0].length <= 3) {
    return fWords[0] === pWords[0] && fWords.length === 1;
  }
  return f === p;
}

export interface FateCheckResult {
  fighterId: string;
  fighterName: string;
  fateName: string;
  description: string;
  partners: { name: string; active: boolean; matchedFighterId?: string }[];
  isActive: boolean;
}

export interface HiddenFateCheckResult {
  fighterId: string;
  fighterName: string;
  partners: { name: string; owned: boolean; inTeam: boolean }[];
}

export interface TeamAnalysis {
  members: Fighter[];
  strikers: Striker[];
  roleCounts: Record<FighterRole, number>;
  soulCounts: Record<string, number>;
  tagCounts: { tag: string; count: number; kind: 'character' | 'skill' | 'season' }[];
  activeFates: FateCheckResult[];
  missingFates: FateCheckResult[];
  hiddenFates: HiddenFateCheckResult[];
  tips: string[];
}

export function analyzeTeam(
  slotIds: (string | null)[],
  strikerIds: (string | null)[],
  allFighters: Fighter[],
  allStrikers: Striker[],
  ownedSet: Set<string>
): TeamAnalysis {
  const byId = new Map(allFighters.map((f) => [f.id, f]));
  const stById = new Map(allStrikers.map((s) => [s.id, s]));

  const members = slotIds
    .map((id) => (id ? byId.get(id) : undefined))
    .filter((f): f is Fighter => Boolean(f));
  const strikers = strikerIds
    .map((id) => (id ? stById.get(id) : undefined))
    .filter((s): s is Striker => Boolean(s));

  const roleCounts: Record<FighterRole, number> = { da: 0, ve: 0, ki: 0, unknown: 0 };
  const soulCounts: Record<string, number> = {};
  const tagMap = new Map<string, { tag: string; count: number; kind: 'character' | 'skill' | 'season' }>();

  for (const m of members) {
    roleCounts[m.role] = (roleCounts[m.role] || 0) + 1;
    if (m.soulType) {
      soulCounts[m.soulType] = (soulCounts[m.soulType] || 0) + 1;
    }
    if (m.season) {
      const k = `season:${m.season}`;
      tagMap.set(k, { tag: m.season, count: (tagMap.get(k)?.count || 0) + 1, kind: 'season' });
    }
    for (const t of m.characterTags) {
      const k = `char:${t}`;
      tagMap.set(k, { tag: t, count: (tagMap.get(k)?.count || 0) + 1, kind: 'character' });
    }
    for (const t of m.skillTags) {
      const k = `skill:${t}`;
      tagMap.set(k, { tag: t, count: (tagMap.get(k)?.count || 0) + 1, kind: 'skill' });
    }
  }

  // Team Fates check (against owned roster OR currently in team)
  const activeFates: FateCheckResult[] = [];
  const missingFates: FateCheckResult[] = [];

  for (const m of members) {
    for (const fate of m.fates) {
      if (fate.type !== 'team' || fate.partners.length === 0) continue;
      // exclude self from partner list
      const otherPartners = fate.partners.filter((p) => !matchesPartnerName(p, m.nameVi));
      if (otherPartners.length === 0) continue;
      const checked = otherPartners.map((pName) => {
        const matchedInTeam = members.find((x) => matchesPartnerName(pName, x.nameVi));
        const matchedAny = matchedInTeam || allFighters.find((x) => matchesPartnerName(pName, x.nameVi));
        const active = Boolean(matchedInTeam || (matchedAny && ownedSet.has(matchedAny.id)));
        return { name: pName, active, matchedFighterId: matchedAny?.id };
      });
      const res: FateCheckResult = {
        fighterId: m.id,
        fighterName: m.nameVi,
        fateName: fate.name,
        description: fate.description,
        partners: checked,
        isActive: checked.every((c) => c.active),
      };
      if (res.isActive) activeFates.push(res);
      else missingFates.push(res);
    }
  }

  // Hidden Fates check
  const hiddenFates: HiddenFateCheckResult[] = members
    .filter((m) => m.hiddenFates.length > 0)
    .map((m) => ({
      fighterId: m.id,
      fighterName: m.nameVi,
      partners: m.hiddenFates.map((pName) => {
        const matched = allFighters.find((x) => matchesPartnerName(pName, x.nameVi));
        const inTeam = members.some((x) => matchesPartnerName(pName, x.nameVi));
        return { name: pName, inTeam, owned: inTeam || Boolean(matched && ownedSet.has(matched.id)) };
      }),
    }));

  // Quick tactical tips
  const tips: string[] = [];
  if (members.length > 0) {
    if (roleCounts.ve === 0) {
      tips.push('Đội hình chưa có võ sĩ Hệ Vệ ở hàng trước — dễ bị dồn sát thương đầu trận.');
    }
    if (roleCounts.da === 0) {
      tips.push('Chưa có võ sĩ Hệ Đả gây sát thương chủ lực.');
    }
    const captainSkillTag = tagMap.get('skill:Kĩ năng đội trưởng') || tagMap.get('skill:Hào quang đội trưởng');
    if (captainSkillTag && captainSkillTag.count >= 2) {
      tips.push(`Có ${captainSkillTag.count} võ sĩ nhãn đội trưởng — nên kiểm tra thứ tự kích hoạt trong mục Kiến thức.`);
    }
    const energySupport = members.filter((m) =>
      m.skillTags.some((t) => normalizeStr(t).includes('ho tro no'))
    );
    if (energySupport.length >= 2) {
      tips.push(
        `Lưu ý: Có ${energySupport.length} võ sĩ [Hỗ trợ nộ khí] (${energySupport.map((e) => e.nameVi).join(', ')}) — một số kỹ năng có thể tốn gấp đôi/4 lần tài nguyên nộ.`
      );
    }
  }

  const tagCounts = Array.from(tagMap.values()).sort((a, b) => b.count - a.count);

  return {
    members,
    strikers,
    roleCounts,
    soulCounts,
    tagCounts,
    activeFates,
    missingFates,
    hiddenFates,
    tips,
  };
}
