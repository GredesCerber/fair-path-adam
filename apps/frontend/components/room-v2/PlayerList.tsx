import type { PlayerState } from '@fairpath/shared';
import clsx from 'clsx';

import {
  roomListItem,
  roomMutedText,
  roomSectionTitle,
  roomSubtleText,
} from './styles';

export interface RoomPlayerListLabels {
  host: string;
  ready: string;
  offline: string;
  disconnected: string;
  spectator: string;
}

export interface RoomPlayerListProps {
  title: string;
  players: PlayerState[];
  highlightPlayerId?: string | null;
  hostPlayerId?: string | null;
  spectatorsTitle?: string;
  spectators?: PlayerState[];
  emptyLabel?: string;
  labels?: RoomPlayerListLabels;
}

function PlayerRow({
  player,
  isHost,
  isActive,
  isHighlight,
  labels,
}: {
  player: PlayerState;
  isHost: boolean;
  isActive: boolean;
  isHighlight: boolean;
  labels: RoomPlayerListLabels;
}) {
  const badges: Array<{ key: string; label: string; className: string }> = [];

  if (isHost) {
    badges.push({ key: 'host', label: labels.host, className: 'text-primary' });
  }

  if (player.isReady && isActive) {
    badges.push({
      key: 'ready',
      label: labels.ready,
      className: 'text-emerald-300',
    });
  }

  if (player.status === 'DISCONNECTED') {
    badges.push({
      key: 'disconnected',
      label: labels.disconnected,
      className: 'text-amber-300',
    });
  }

  if (player.status === 'LEFT') {
    badges.push({
      key: 'left',
      label: labels.offline,
      className: 'text-slate-500',
    });
  }

  return (
    <li
      className={clsx(roomListItem, 'flex items-center justify-between px-3 py-3 text-sm transition-colors', {
        'border-emerald-400/50 bg-emerald-500/15 text-emerald-100': isHighlight,
        'opacity-70': !isActive,
      })}
    >
      <div className="flex flex-col">
        <span className="font-medium text-slate-100">{player.displayName}</span>
        {player.role === 'SPECTATOR' ? (
          <span className={clsx('text-[11px] uppercase tracking-wide', roomMutedText)}>
            {labels.spectator}
          </span>
        ) : null}
      </div>
      {badges.length > 0 ? (
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-wide text-slate-400">
          {badges.map((badge) => (
            <span key={badge.key} className={badge.className}>
              {badge.label}
            </span>
          ))}
        </div>
      ) : null}
    </li>
  );
}

export function RoomPlayerList({
  title,
  players,
  highlightPlayerId = null,
  hostPlayerId = null,
  spectatorsTitle,
  spectators,
  emptyLabel,
  labels = {
    host: 'Host',
    ready: 'Ready',
    offline: 'Offline',
    disconnected: 'Disconnected',
    spectator: 'Spectator',
  },
}: RoomPlayerListProps) {
  const activePlayers = players.filter((player) => player.status !== 'LEFT');
  const emptyMessage = emptyLabel ?? 'No players yet';

  return (
    <div className="space-y-4">
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className={roomSectionTitle}>
            {title}
          </h2>
          <span className={clsx('text-xs font-medium', roomSubtleText)}>
            {activePlayers.length}/{players.length}
          </span>
        </div>
        {players.length > 0 ? (
          <ul className="space-y-2">
            {players.map((player) => (
              <PlayerRow
                key={player.id}
                player={player}
                isHost={player.id === hostPlayerId || player.userId === hostPlayerId}
                isActive={player.status !== 'LEFT'}
                isHighlight={Boolean(
                  highlightPlayerId &&
                    (player.id === highlightPlayerId || player.userId === highlightPlayerId),
                )}
                labels={labels}
              />
            ))}
          </ul>
        ) : (
          <p className={clsx('text-xs', roomSubtleText)}>{emptyMessage}</p>
        )}
      </section>

      {Array.isArray(spectators) && spectators.length > 0 ? (
        <section className="space-y-2">
          <h3 className={clsx('text-xs font-semibold uppercase tracking-wide', roomMutedText)}>
            {spectatorsTitle ?? 'Spectators'}
          </h3>
          <ul className="space-y-2">
            {spectators.map((player) => (
              <PlayerRow
                key={player.id}
                player={player}
                isHost={false}
                isActive={player.status !== 'LEFT'}
                isHighlight={false}
                labels={labels}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
