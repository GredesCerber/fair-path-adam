import type { PropsWithChildren } from 'react';
import clsx from 'clsx';
import type { BoardTile as SharedBoardTile } from '@fairpath/shared/types/game';

export type BoardTileProps = PropsWithChildren<{
  label: string;
  type: SharedBoardTile['type'];
}>;

export const BoardTile = ({ label, type, children }: BoardTileProps) => {
  const colorByType: Record<SharedBoardTile['type'], string> = {
    START: 'bg-emerald-600/30 border-emerald-400/40',
    EVENT: 'bg-amber-500/20 border-amber-400/40',
    BONUS: 'bg-cyan-500/20 border-cyan-300/40',
    PENALTY: 'bg-rose-500/20 border-rose-400/40',
  };

  const tileType = type as SharedBoardTile['type'];

  return (
    <div
      className={clsx(
        'rounded-xl border p-3 text-sm text-white',
        colorByType[tileType],
      )}
    >
      <p className="font-semibold">{label}</p>
      <div className="mt-2 flex flex-wrap gap-1">{children}</div>
    </div>
  );
};
