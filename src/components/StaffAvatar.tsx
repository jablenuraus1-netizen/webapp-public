import { useState } from 'react';
import { getInitials } from '../lib/format.ts';

interface StaffAvatarProps {
  fullName: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function StaffAvatar({ fullName, avatarUrl, size = 'md' }: StaffAvatarProps) {
  const [failed, setFailed] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
        ? 'w-14 h-14 text-base'
        : 'w-10 h-10 text-xs';

  if (avatarUrl && !failed) {
    return (
      <img
        src={avatarUrl}
        alt={fullName}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-xl object-cover ring-1 ring-zinc-200 dark:ring-zinc-700/80 shrink-0 bg-zinc-100 dark:bg-zinc-800`}
      />
    );
  }

  return (
    <div
      aria-label={fullName}
      className={`${sizeClass} rounded-xl bg-gradient-to-br from-blue-500/15 via-zinc-100 to-amber-500/10 dark:from-blue-500/20 dark:via-zinc-800/90 dark:to-amber-500/10 ring-1 ring-zinc-200/90 dark:ring-zinc-700/80 text-blue-700 dark:text-blue-300 font-semibold flex items-center justify-center shrink-0 tracking-tight`}
    >
      {getInitials(fullName)}
    </div>
  );
}
