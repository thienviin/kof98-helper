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
import { ROLE_META, type FighterRole, type Rarity, RARITY_META } from '../types';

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

  const ringColor =
    rarity === 'LR'
      ? 'border-[#D4A843]/70'
      : rarity === 'UR'
        ? 'border-[#A855F7]/70'
        : rarity === 'SR'
          ? 'border-[#38BDF8]/60'
          : 'border-[#242B3A]';

  const roleMeta = ROLE_META[role];

  return (
    <div
      className={`relative shrink-0 overflow-hidden border bg-[#1C2230] ${ringColor} ${SIZE_CLS[size]} ${className}`}
    >
      {imageUrl && !failed ? (
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#232A3B] to-[#0E1118] font-black tracking-tight text-[#D4A843]">
          {initials || 'KF'}
        </div>
      )}
      {role !== 'unknown' && (
        <span
          className={`absolute bottom-0.5 right-0.5 rounded px-1 py-0.5 text-[9px] font-black leading-none backdrop-blur-sm border ${roleMeta.bg} ${roleMeta.color} ${roleMeta.border}`}
        >
          {roleMeta.short}
        </span>
      )}
      {rarity && size !== 'sm' && (
        <span
          className={`absolute left-0.5 top-0.5 rounded px-1 py-0.5 text-[9px] leading-none shadow ${RARITY_META[rarity].badge}`}
        >
          {rarity}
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
