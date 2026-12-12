import { AVATAR_PRESETS } from '../services/data/types';
import { MediaImage } from './MediaImage';

interface AvatarBadgeProps {
  nickname: string;
  preset?: string;
  mediaId?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-12 h-12 text-sm',
  xl: 'w-16 h-16 text-lg',
};

export function AvatarBadge({
  nickname,
  preset = 'forest',
  mediaId,
  size = 'md',
  className = '',
}: AvatarBadgeProps) {
  const sizeCls = SIZE_MAP[size];
  const initials = (nickname || 'G')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (mediaId) {
    return (
      <div
        className={`${sizeCls} rounded-full overflow-hidden border border-[#FAF8F2] shadow-sm shrink-0 ${className}`}
        title={nickname}
      >
        <MediaImage
          mediaId={mediaId}
          alt={nickname}
          className="w-full h-full object-cover"
          fallbackLabel={initials}
        />
      </div>
    );
  }

  const found = AVATAR_PRESETS.find((p) => p.id === preset) || AVATAR_PRESETS[0];

  return (
    <div
      className={`${sizeCls} rounded-full flex items-center justify-center font-semibold tracking-tight border border-[#FAF8F2] shadow-sm shrink-0 select-none ${className}`}
      style={{ backgroundColor: found.bg, color: found.text }}
      title={nickname}
      aria-label={nickname}
    >
      {initials}
    </div>
  );
}
