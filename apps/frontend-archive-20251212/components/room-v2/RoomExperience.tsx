import { Fragment, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { useTranslation } from 'next-i18next';
import type { GameFlowPhase, GameFlowState, PlayerState, Room } from '@fairpath/shared';
import { Card } from '@fairpath/ui';

import { RoomLayout } from './RoomLayout';
import { RoomTopBar, type RoomTopBarTone } from './TopBar';
import { RoomPlayerList } from './PlayerList';
import { RoomMobileNav } from './MobileNav';
import { RoomMobileSheet } from './MobileSheet';
import {
  roomMutedText,
  roomSectionTitle,
  roomSubtleText,
  roomSurfaces,
} from './styles';
import { useIsMobile } from '../../lib/useIsMobile';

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
  mainExtras?: ReactNode;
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
  mainExtras,
  timeline,
  footer,
  alerts,
}: RoomExperienceProps) {
  const { t } = useTranslation('common');
  const isMobile = useIsMobile();
  const isPreRound = phase === 'idle';
  const isAppealPhase = phase === 'appealPhase';
  const isFinalPhase = phase === 'finalPhase';
  const isFocusedPlayPhase =
    phase === 'answerPhase' || phase === 'reviewPhase' || phase === 'resultsPhase';
  // Hide sidebar and timeline during pre-round, focused play phases, appeal phase and final phase
  const hideSidebar = isPreRound || isFocusedPlayPhase || isAppealPhase || isFinalPhase;
  const hideTimeline = isPreRound || isFocusedPlayPhase || isAppealPhase || isFinalPhase;
  const hideMainExtras = isFocusedPlayPhase || isAppealPhase || isFinalPhase;
  const [activeSheet, setActiveSheet] = useState<'players' | 'timeline' | 'info' | null>(null);

  useEffect(() => {
    if (!isMobile && activeSheet) {
      setActiveSheet(null);
    }
  }, [activeSheet, isMobile]);

  useEffect(() => {
    if ((hideSidebar && activeSheet === 'players') || (hideTimeline && activeSheet === 'timeline')) {
      setActiveSheet(null);
    }
  }, [activeSheet, hideSidebar, hideTimeline]);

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

  const sidebar = useMemo(
    () => (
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
    ),
    [
      activePlayers,
      highlightPlayerId,
      hostPlayerId,
      playerLabels,
      spectators,
      t,
    ],
  );

  const visibleSidebar = hideSidebar ? null : sidebar;

  const meta = (
    <div className="flex flex-col gap-1 text-xs">
      <span className={roomMutedText}>{roundLabel}</span>
      <span className={roomMutedText}>{timerLabel}</span>
    </div>
  );

  const fallbackStage = (
    <Card className={clsx(roomSurfaces.primary, 'text-slate-200')}>
      <div className="space-y-4 p-5">
        <h2 className="text-lg font-semibold text-slate-100">
          {t('roomUiV2.placeholder.title')}
        </h2>
        <p className={clsx('text-sm', roomMutedText)}>
          {t('roomUiV2.placeholder.description')}
        </p>
        <p className={clsx('text-xs', roomSubtleText)}>
          {t('roomUiV2.placeholder.helper')}
        </p>
      </div>
    </Card>
  );

  const stageNode = stage ?? fallbackStage;
  const mainSections: Array<{ key: string; node: ReactNode }> = [];

  if (!isMobile && alerts) {
    mainSections.push({ key: 'alerts', node: alerts });
  }

  if (isPreRound) {
    mainSections.push({ key: 'stage', node: stageNode });
    if (mainExtras && !hideMainExtras) {
      mainSections.push({ key: 'extras', node: mainExtras });
    }
  } else if (isFocusedPlayPhase || isAppealPhase) {
    mainSections.push({ key: 'stage', node: stageNode });
  } else {
    if (mainExtras && !hideMainExtras) {
      mainSections.push({ key: 'extras', node: mainExtras });
    }
    mainSections.push({ key: 'stage', node: stageNode });
  }

  const main = (
    <div className="space-y-5">
      {mainSections.map(({ key, node }) => (
        <Fragment key={key}>{node}</Fragment>
      ))}
    </div>
  );

  const infoPanel = useMemo(() => {
    if (!alerts && !footer) {
      return null;
    }
    return (
      <div className="space-y-4 text-sm text-slate-200">
        <Card className={clsx(roomSurfaces.primary, 'p-5')}>
          <div className="space-y-2">
            <span className={roomSectionTitle}>
              {t('roomUiV2.mobileInfo.statusTitle')}
            </span>
            <div className="text-sm text-slate-100">
              {statusLabel}
            </div>
            <div className={clsx('text-xs', roomMutedText)}>{subtitle}</div>
            <div className={clsx('text-xs', roomMutedText)}>
              {roundLabel} · {timerLabel}
            </div>
          </div>
        </Card>
        {alerts ? <div className="space-y-4">{alerts}</div> : null}
        {footer ? <div className="space-y-4">{footer}</div> : null}
      </div>
    );
  }, [alerts, footer, roundLabel, statusLabel, subtitle, t, timerLabel]);

  const playersLabel = t('roomUiV2.mobileNav.players');
  const timelineLabel = t('roomUiV2.mobileNav.timeline');
  const infoLabel = t('roomUiV2.mobileNav.info');
  const closeSheet = useCallback(() => {
    setActiveSheet(null);
  }, []);

  const mobileNav = useMemo(() => {
    if (!isMobile) {
      return null;
    }

    const items: Array<{
      id: 'players' | 'timeline' | 'info';
      label: string;
      onSelect: () => void;
      active: boolean;
      disabled?: boolean;
    }> = [];

    if (visibleSidebar) {
      items.push({
        id: 'players',
        label: playersLabel,
        onSelect: () => setActiveSheet('players'),
        active: activeSheet === 'players',
      });
    }

    if (!hideTimeline && timeline) {
      items.push({
        id: 'timeline',
        label: timelineLabel,
        onSelect: () => setActiveSheet('timeline'),
        active: activeSheet === 'timeline',
      });
    }

    if (infoPanel) {
      items.push({
        id: 'info',
        label: infoLabel,
        onSelect: () => setActiveSheet('info'),
        active: activeSheet === 'info',
      });
    }

    if (!items.length) {
      return null;
    }

    return <RoomMobileNav items={items} />;
  }, [activeSheet, hideTimeline, infoLabel, infoPanel, isMobile, playersLabel, timeline, timelineLabel, visibleSidebar]);

  const layoutSidebar = isMobile ? null : visibleSidebar;
  const layoutTimeline = isMobile || hideTimeline ? null : timeline;
  const layoutFooter = isMobile ? null : footer;

  const sheet = (() => {
    if (!isMobile || !activeSheet) {
      return null;
    }

    if (activeSheet === 'players' && visibleSidebar) {
      return (
        <RoomMobileSheet title={playersLabel} onClose={closeSheet}>
          {visibleSidebar}
        </RoomMobileSheet>
      );
    }

    if (activeSheet === 'timeline' && !hideTimeline && timeline) {
      return (
        <RoomMobileSheet title={timelineLabel} onClose={closeSheet}>
          {timeline}
        </RoomMobileSheet>
      );
    }

    if (activeSheet === 'info' && infoPanel) {
      return (
        <RoomMobileSheet title={infoLabel} onClose={closeSheet}>
          {infoPanel}
        </RoomMobileSheet>
      );
    }

    return null;
  })();

  return (
    <>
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
        sidebar={layoutSidebar}
        main={main}
        timeline={layoutTimeline}
        footer={layoutFooter}
        mobileNav={mobileNav}
      />
      {sheet}
    </>
  );
}
