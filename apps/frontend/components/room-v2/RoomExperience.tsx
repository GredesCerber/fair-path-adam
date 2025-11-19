import { ReactNode, useMemo } from 'react';
import { useTranslation } from 'next-i18next';
import type { GameFlowPhase, GameFlowState, PlayerState, Room } from '@fairpath/shared';
import { Card } from '@fairpath/ui';

import { RoomLayout } from './RoomLayout';
import { RoomTopBar, type RoomTopBarTone } from './TopBar';
import { RoomPlayerList } from './PlayerList';

type PhaseToneMap = Partial<Record<GameFlowPhase, RoomTopBarTone>>;

const phaseToneMap: PhaseToneMap = {
  idle: 'info',
  answerPhase: 'info',
  reviewPhase: 'warning',
  resultsPhase: 'success',
  appealPhase: 'warning',
  finalPhase: 'success',
};

function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const remainder = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

export interface RoomExperienceProps {
  room: Room;
  state: GameFlowState | null;
  phase: GameFlowPhase;
  deadline: string | null;
  remainingSeconds: number;
  players: PlayerState[];
  self: PlayerState | null;
  actions?: ReactNode;
  stage?: ReactNode;
  timeline?: ReactNode;
  footer?: ReactNode;
  alerts?: ReactNode;
}

export function RoomExperience({
  room,
  state,
  phase,
  deadline,
  remainingSeconds,
  players,
  self,
  actions,
  stage,
  timeline,
  footer,
  alerts,
}: RoomExperienceProps) {
  const { t } = useTranslation('common');

  const statusTone = phaseToneMap[phase] ?? 'neutral';
  const statusLabel = t(`roomUiV2.topBar.phase.${phase}`);
  const subtitle = t('roomUiV2.topBar.subtitle', {
    code: room.code ?? room.id,
  });

  const currentRoundNumber = state?.currentRound?.roundNumber ?? room.currentRound ?? null;
  const totalRounds = state?.config.totalRounds ?? room.roundLimit ?? null;

  const roundLabel = useMemo(() => {
    if (typeof currentRoundNumber === 'number' && currentRoundNumber > 0) {
      if (typeof totalRounds === 'number' && totalRounds > 0) {
        return t('roomUiV2.topBar.roundMeta', {
          current: currentRoundNumber,
          total: totalRounds,
        });
      }
      return t('roomUiV2.topBar.roundMetaSingle', {
        current: currentRoundNumber,
      });
    }
    if (typeof totalRounds === 'number' && totalRounds > 0) {
      return t('roomUiV2.topBar.roundMeta', {
        current: 0,
        total: totalRounds,
      });
    }
    return t('roomUiV2.topBar.roundMetaUnknown');
  }, [currentRoundNumber, t, totalRounds]);

  const timerLabel = useMemo(() => {
    if (!deadline) {
      return t('roomUiV2.topBar.timerPaused');
    }
    if (remainingSeconds <= 0) {
      return t('roomUiV2.topBar.timerExpired');
    }
    return t('roomUiV2.topBar.timerActive', {
      time: formatCountdown(remainingSeconds),
    });
  }, [deadline, remainingSeconds, t]);

  const highlightPlayerId = self?.id ?? self?.userId ?? null;
  const hostPlayerId = room.hostId ?? null;

  const activePlayers = useMemo(
    () => players.filter((player) => player.role !== 'SPECTATOR'),
    [players],
  );

  const spectators = useMemo(() => {
    if (Array.isArray(room.spectators) && room.spectators.length > 0) {
      return room.spectators;
    }
    return players.filter((player) => player.role === 'SPECTATOR');
  }, [players, room.spectators]);

  const playerLabels = useMemo(
    () => ({
      host: t('roomUiV2.playerList.badges.host'),
      ready: t('roomUiV2.playerList.badges.ready'),
      offline: t('roomUiV2.playerList.badges.offline'),
      disconnected: t('roomUiV2.playerList.badges.disconnected'),
      spectator: t('roomUiV2.playerList.badges.spectator'),
    }),
    [t],
  );

  const sidebar = (
    <RoomPlayerList
      title={t('roomUiV2.playerList.title')}
      players={activePlayers}
      highlightPlayerId={highlightPlayerId}
      hostPlayerId={hostPlayerId}
      spectatorsTitle={t('roomUiV2.playerList.spectatorsTitle')}
      spectators={spectators}
      emptyLabel={t('roomUiV2.playerList.empty')}
      labels={playerLabels}
    />
  );

  const meta = (
    <div className="flex flex-col gap-1 text-xs text-slate-300">
      <span>{roundLabel}</span>
      <span>{timerLabel}</span>
    </div>
  );

  const fallbackStage = (
    <Card className="border border-slate-800/60 bg-slate-900/70 text-slate-200">
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-100">
          {t('roomUiV2.placeholder.title')}
        </h2>
        <p className="text-sm text-slate-300">
          {t('roomUiV2.placeholder.description')}
        </p>
        <p className="text-xs text-slate-500">
          {t('roomUiV2.placeholder.helper')}
        </p>
      </div>
    </Card>
  );

  const main = (
    <div className="space-y-4">
      {alerts}
      {stage ?? fallbackStage}
    </div>
  );

  return (
    <RoomLayout
      topBar={
        <RoomTopBar
          title={room.name ?? t('gameView.defaultRoomTitle')}
          subtitle={subtitle}
          statusLabel={statusLabel}
          statusTone={statusTone}
          meta={meta}
          actions={actions}
        />
      }
      sidebar={sidebar}
      main={main}
      timeline={timeline}
      footer={footer}
    />
  );
}
