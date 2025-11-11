/**
 * @jest-environment jsdom
 */
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import type {
  GameState,
  PlayerState,
  Room,
  RoomTimelineEvent,
  RoundAppeal,
  RoundAssignmentsPayload,
  RoundState,
} from '@fairpath/shared';
import { GameView } from '../GameView';

jest.mock('next-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (options && typeof options.name === 'string') {
        return `${key}:${options.name}`;
      }
      return key;
    },
  }),
}));

jest.mock('@fairpath/ui', () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button type="button" {...props}>
      {children}
    </button>
  ),
  Card: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>{children}</div>
  ),
}));

jest.mock('../TimelinePanel', () => ({
  TimelinePanel: () => null,
}));

function buildRound(overrides: Partial<RoundState> = {}): RoundState {
  const now = new Date().toISOString();
  const base: RoundState = {
    roundId: 'round-1',
    roomId: 'room-1',
    roundNumber: 1,
    hostId: 'player-host',
    activePlayerId: 'player-1',
    scenario: {
      id: 'scenario-1',
      cardId: 'card-1',
      title: 'Scenario',
      prompt: 'Prompt',
      category: 'HONESTY',
      difficulty: 'EASY',
      locale: 'ru',
    },
    participants: [
      {
        playerId: 'player-host',
        displayName: 'Host',
        isHost: true,
        avatarUrl: null,
        order: 0,
      },
      {
        playerId: 'player-1',
        displayName: 'Player 1',
        isHost: false,
        avatarUrl: null,
        order: 1,
      },
      {
        playerId: 'player-2',
        displayName: 'Player 2',
        isHost: false,
        avatarUrl: null,
        order: 2,
      },
    ],
    phase: 'SCORING',
    phaseStartedAt: now,
    phaseEndsAt: null,
    phaseVersion: 1,
    settings: {
      durations: { collectSec: 60, reviewSec: 60, breakSec: 30 },
      allowSelfVote: true,
      allowComments: true,
      revealAuthorsOnReview: true,
      scoring: {
        minimumVotesToScore: 1,
        allowNegativeScores: false,
        voteWeights: { approve: 1, neutral: 0, reject: -1 },
        virtueWeights: { honesty: 1, fairness: 1, responsibility: 1 },
      },
    },
    answers: [
      {
        id: 'answer-1',
        authorId: 'player-2',
        text: 'Answer from player 2',
        createdAt: now,
        updatedAt: now,
        isAnonymous: false,
      },
    ],
    votes: [],
    timeline: [],
    timers: { version: 1 },
    appeals: [],
    summary: undefined,
    createdAt: now,
    updatedAt: now,
    metadata: {},
  } satisfies RoundState & Record<string, unknown>;

  return {
    ...base,
    ...overrides,
    participants: overrides.participants ?? base.participants,
    answers: overrides.answers ?? base.answers,
    votes: overrides.votes ?? base.votes,
    timeline: overrides.timeline ?? base.timeline,
    appeals: overrides.appeals ?? base.appeals,
    timers: overrides.timers ?? base.timers,
    settings: overrides.settings ?? base.settings,
    metadata: overrides.metadata ?? base.metadata,
  };
}

const basePlayers: PlayerState[] = [
  {
    id: 'player-host',
    userId: 'user-host',
    displayName: 'Host',
    position: 0,
    honestyPoints: 0,
    fairnessPoints: 0,
    responsibilityPoints: 0,
    reputationPoints: 0,
    status: 'ACTIVE',
    role: 'HOST',
    isHost: true,
    isReady: true,
  },
  {
    id: 'player-1',
    userId: 'user-1',
    displayName: 'Player 1',
    position: 1,
    honestyPoints: 0,
    fairnessPoints: 0,
    responsibilityPoints: 0,
    reputationPoints: 0,
    status: 'ACTIVE',
    role: 'PLAYER',
    isHost: false,
    isReady: true,
  },
  {
    id: 'player-2',
    userId: 'user-2',
    displayName: 'Player 2',
    position: 2,
    honestyPoints: 0,
    fairnessPoints: 0,
    responsibilityPoints: 0,
    reputationPoints: 0,
    status: 'ACTIVE',
    role: 'PLAYER',
    isHost: false,
    isReady: true,
  },
];

const baseRoom: Room = {
  id: 'room-1',
  code: 'CODE',
  name: 'Room',
  hostId: 'player-host',
  status: 'IN_PROGRESS',
  phase: 'ROUND_ACTIVE',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  currentRound: 1,
  roundLimit: 6,
  currentPlayerId: 'player-1',
  config: {
    minPlayers: 1,
    maxPlayers: 4,
    roundLimit: 6,
    collectTimerSec: 60,
    reviewTimerSec: 90,
    readyTimerSec: 60,
    gracePeriodSec: 10,
    breakTimerSec: 30,
    privacy: 'PUBLIC',
    allowSpectators: true,
    cardPackIds: [],
    virtueWeights: { honesty: 1, fairness: 1, responsibility: 1 },
    modifiers: [],
    autoAdvance: true,
    botEnabled: false,
    turnTimerSec: 60,
  },
  players: basePlayers,
  spectators: [],
  readyCount: 0,
  readyThreshold: 0,
  isPrivate: false,
  allowSpectators: true,
  autoAdvance: true,
};

const emptyAssignments: RoundAssignmentsPayload | null = null;
const emptyGame: GameState | null = null;
const emptyTimeline: RoomTimelineEvent[] = [];

describe('GameView appeals workflow', () => {
  let originalPrompt: typeof window.prompt;

  beforeAll(() => {
    (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    originalPrompt = window.prompt;
  });

  afterEach(() => {
    window.prompt = originalPrompt;
  });

  it('submits appeal request with the provided prompt reason', async () => {
    const round = buildRound();
    const self = basePlayers.find((player) => player.id === 'player-2')!;
    const onSubmitAppeal = jest.fn().mockResolvedValue(true);

    window.prompt = jest.fn().mockReturnValue('Need review');

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <GameView
          room={baseRoom}
          round={{ ...round, appeals: [] }}
          assignments={emptyAssignments}
          game={emptyGame}
          players={basePlayers}
          spectators={[]}
          self={self}
          timeline={emptyTimeline}
          timelineLoading={false}
          answerStatus={{ isPending: false, error: null }}
          voteStatus={{ isPending: false, error: null, answeringId: null }}
          appealStatus={{
            isPending: false,
            error: null,
            answerId: null,
            appealId: null,
          }}
          onSubmitAnswer={async () => {}}
          onSubmitVote={async () => true}
          onSubmitAppeal={onSubmitAppeal}
          isHost={false}
        />,
      );
    });

    const appealButton = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent === 'gameView.appeals.request',
    );
    expect(appealButton).toBeDefined();

    await act(async () => {
      appealButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(onSubmitAppeal).toHaveBeenCalledWith('answer-1', 'Need review');

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it('allows hosts to resolve appeals and forwards decision metadata', async () => {
    const roundAppeal: RoundAppeal = {
      id: 'appeal-1',
      roundId: 'round-1',
      answerId: 'answer-1',
      playerId: 'player-2',
      tone: 'calm',
      stage: 'DISCUSSION',
      status: 'PENDING',
      submittedAt: new Date().toISOString(),
      discussion: [],
      votes: [],
    };

    const round = buildRound({ appeals: [roundAppeal] });
    const self = basePlayers.find((player) => player.id === 'player-host')!;
    const onResolveAppeal = jest.fn().mockResolvedValue(true);

    window.prompt = jest.fn().mockReturnValue('Reviewed');

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <GameView
          room={baseRoom}
          round={round}
          assignments={emptyAssignments}
          game={emptyGame}
          players={basePlayers}
          spectators={[]}
          self={self}
          timeline={emptyTimeline}
          timelineLoading={false}
          answerStatus={{ isPending: false, error: null }}
          voteStatus={{ isPending: false, error: null, answeringId: null }}
          appealStatus={{
            isPending: false,
            error: null,
            answerId: null,
            appealId: null,
          }}
          onSubmitAnswer={async () => {}}
          onSubmitVote={async () => true}
          onSubmitAppeal={async () => true}
          onResolveAppeal={onResolveAppeal}
          isHost={true}
        />,
      );
    });

    const resolveButton = Array.from(container.querySelectorAll('button')).find(
      (button) =>
        typeof button.textContent === 'string' &&
        button.textContent.includes('gameView.appeals.resolve'),
    );
    expect(resolveButton).toBeDefined();

    await act(async () => {
      resolveButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(onResolveAppeal).toHaveBeenCalledWith(
      'appeal-1',
      'RESOLVED',
      'answer-1',
      'Reviewed',
    );

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});
