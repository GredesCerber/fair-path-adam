import type { PlayerState } from '@fairpath/shared';

export interface PlayerTokenProps {
  player: PlayerState;
}

const TOKEN_COLORS = [
  'bg-emerald-500',
  'bg-sky-500',
  'bg-amber-500',
  'bg-fuchsia-500',
  'bg-rose-500',
  'bg-cyan-500',
];

function resolveInitials(name: string) {
  const segments = name.split(/\s+/).filter(Boolean);
  if (segments.length === 0) {
    return name.slice(0, 2).toUpperCase() || 'P';
  }

  const initials = segments
    .slice(0, 2)
    .map((segment) => segment.charAt(0).toUpperCase())
    .join('');

  return initials || name.slice(0, 2).toUpperCase();
}

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    const charCode = value.charCodeAt(index);
    hash = (hash << 5) - hash + charCode;
    hash |= 0;
  }
  return Math.abs(hash);
}

export const PlayerToken = ({ player }: PlayerTokenProps) => {
  const initials = resolveInitials(player.displayName || 'P');
  const color = TOKEN_COLORS[hashString(player.id) % TOKEN_COLORS.length];

  return (
    <span
      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-white shadow ${color}`}
      title={player.displayName}
      data-testid={`player-token-${player.id}`}
    >
      {initials}
    </span>
  );
};
