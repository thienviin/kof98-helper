import { useState } from 'react';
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
} from 'lucide-react';
import { ROLE_META, APTITUDE_NUM, type FighterRole, type Rarity, RARITY_META } from '../types';

interface FighterAvatarProps {
  name: string;
  imageUrl?: string;
  rarity?: Rarity;
  role?: FighterRole;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLS = {
  sm: 'w-10 h-10 text-xs rounded-lg',
  md: 'w-14 h-14 text-sm rounded-xl',
  lg: 'w-20 h-20 text-lg rounded-xl',
  xl: 'w-28 h-28 text-2xl rounded-2xl',
};

export function FighterAvatar({
  name,
  imageUrl,
  rarity,
  role = 'unknown',
  size = 'md',
  className = '',
}: FighterAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const ringClass =
    rarity === 'LR'
      ? 'border-[#F3CD6E]/75 shadow-[0_0_0_1px_rgba(212,168,67,0.22),0_6px_18px_-8px_rgba(212,168,67,0.65)]'
      : rarity === 'UR'
        ? 'border-[#C084FC]/75 shadow-[0_0_0_1px_rgba(168,85,247,0.22),0_6px_18px_-8px_rgba(168,85,247,0.6)]'
        : rarity === 'SR'
          ? 'border-[#7DD3FC]/70 shadow-[0_0_0_1px_rgba(56,189,248,0.2),0_6px_16px_-8px_rgba(56,189,248,0.55)]'
          : rarity === 'R'
            ? 'border-emerald-400/70 shadow-[0_0_0_1px_rgba(16,185,129,0.2),0_6px_16px_-8px_rgba(16,185,129,0.5)]'
            : rarity === 'N'
              ? 'border-slate-400/60 shadow-[0_4px_12px_-6px_rgba(0,0,0,0.75)]'
              : 'border-white/10 shadow-[0_4px_12px_-6px_rgba(0,0,0,0.75)]';

  const roleMeta = ROLE_META[role];

  return (
    <div
      className={`relative shrink-0 overflow-hidden border bg-[#161B26] ${ringClass} ${SIZE_CLS[size]} ${className}`}
    >
      {imageUrl && !failed ? (
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#232A3B] to-[#0E1118] font-black tracking-tight text-[#D4A843]">
          {initials || 'KF'}
        </div>
      )}
      {role !== 'unknown' && (
        <span
          className={`absolute bottom-0.5 right-0.5 rounded-md border px-1 py-0.5 text-[9px] font-black leading-none backdrop-blur-md shadow ${roleMeta.bg} ${roleMeta.color} ${roleMeta.border}`}
        >
          {roleMeta.short}
        </span>
      )}
      {rarity && size !== 'sm' && (
        <span
          className={`tabular-nums absolute left-0.5 top-0.5 rounded-md px-1 py-0.5 text-[9px] leading-none shadow-md ${RARITY_META[rarity].badge}`}
        >
          {APTITUDE_NUM[rarity]}
        </span>
      )}
    </div>
  );
}

export {
  Swords,
  Users,
  GitCompare,
  BookOpen,
  UserCheck,
  RefreshCw,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
};
