import { useEffect, useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { AppLayout } from '../../components/layout/AppLayout';
import { Alert, Badge, Button, Card, Loading, buttonClass } from '../../components/ui';
import { Lobby } from '../../components/game-flow/Lobby';
import { PasswordForm } from '../../components/game-flow/PasswordForm';
import { RoundHeader } from '../../components/game-flow/RoundHeader';
import { WhoIsReady } from '../../components/game-flow/WhoIsReady';
import { AnswerStage } from '../../components/game-flow/stages/AnswerStage';
import { ReviewStage, type ReviewItem } from '../../components/game-flow/stages/ReviewStage';
import { ResultsStage } from '../../components/game-flow/stages/ResultsStage';
import { FinalStage } from '../../components/game-flow/stages/FinalStage';
import { cardText } from '../../lib/cardText';
import { getUserId } from '../../lib/identity';
import { translationProps } from '../../lib/pageProps';
import { useErrorText } from '../../lib/useErrorText';
import { useGameFlow } from '../../lib/useGameFlow';
import { useRoomState } from '../../lib/useRoomState';

const STATUS_TONES = { LOBBY: 'info', IN_PROGRESS: 'warning' } as const;

// The server keeps running games in memory: after a restart there is no round to
// wait for, so say it instead of spinning for ever.
function Starting() {
  const { t } = useTranslation('common');
  const [lost, setLost] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLost(true), 8000);
    return () => clearTimeout(timer);
  }, []);
  return lost ? (
    <Alert>{t('game.lost')}</Alert>
  ) : (
    <Loading text={t('common.loading')} />
  );
}

export default function GameRoomPage() {
  const { t } = useTranslation('common');
  const errorText = useErrorText();
  const router = useRouter();
  const { locale = 'en' } = router;
  const roomId = typeof router.query.roomId === 'string' ? router.query.roomId : null;
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [finalOpen, setFinalOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // Drives the countdowns.
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  const room = useRoomState(roomId);
  // The first request for an identity can fail. Who has joined a room has one,
  // so ask again then.
  const joined = Boolean(room.state);
  useEffect(() => {
    getUserId()
      .then(setCurrentUserId)
      .catch(() => setCurrentUserId(null));
  }, [joined]);
  const game = useGameFlow(roomId);
  const { flow } = game;

  // A message about one stage must not follow the player into the next.
  const stage = `${flow?.currentRound?.roundNumber} ${flow?.currentRound?.phase}`;
  const { clearError } = game;
  useEffect(() => {
    setActionError(null);
    clearError();
  }, [stage, clearError]);

  const report = async (action: Promise<{ ok: boolean; error?: string }>) => {
    const result = await action;
    setActionError(result.ok ? null : (result.error ?? 'unknown'));
    return result;
  };

  if (room.passwordPrompt) {
    return (
      <AppLayout title={t('rooms.password.title')}>
        <div className="px-3 py-8">
          <PasswordForm error={room.passwordPrompt.error} onSubmit={room.joinRoom} />
        </div>
      </AppLayout>
    );
  }

  if (!room.state) {
    return (
      <AppLayout>
        {room.error ? (
          <div className="mx-auto max-w-md space-y-4 px-3 py-16 text-center">
            <Alert>{errorText(room.error)}</Alert>
            <Link href="/rooms" className={buttonClass()}>
              {t('game.toRooms')}
            </Link>
          </div>
        ) : (
          <Loading text={t('common.loading')} />
        )}
      </AppLayout>
    );
  }

  const { room: info } = room.state;
  const isHost = Boolean(currentUserId) && info.hostId === currentUserId;
  const players = info.players ?? [];
  const me = players.find((player) => player.userId === currentUserId);
  const inLobby = info.status !== 'IN_PROGRESS' && info.status !== 'FINISHED';
  const error = actionError ?? game.error ?? room.error;

  const nameOf = (playerId: string) =>
    flow?.scoreboard.find((entry) => entry.playerId === playerId)?.displayName ??
    players.find((player) => player.id === playerId)?.displayName ??
    t('game.player');
  const secondsLeft = (deadline?: string) =>
    deadline ? Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000)) : 0;

  const content = () => {
    if (inLobby) {
      return (
        <Lobby
          room={info}
          isHost={isHost}
          onStart={() => report(room.startGame())}
          onSave={(config) => report(room.updateConfig(config))}
        />
      );
    }

    // The game ends with its last round: everybody sees the scores of that round
    // first. In a game of one round the final table says the same.
    const lastRoundSeen =
      finalOpen || !flow?.currentRound || flow.config.totalRounds < 2;
    if (flow?.finalResults && lastRoundSeen) {
      const ranking = [...flow.finalResults.scoreboard]
        .sort((a, b) => b.totalPoints - a.totalPoints)
        .map((entry) => ({
          playerId: entry.playerId,
          playerName: nameOf(entry.playerId),
          score: entry.totalPoints,
          virtueScores: {
            honesty: entry.honestyTotal,
            justice: entry.justiceTotal,
            responsibility: entry.responsibilityTotal,
          },
        }));
      return (
        <FinalStage
          players={ranking}
          rounds={flow.finalResults.rounds.length}
          answers={flow.finalResults.rounds.reduce(
            (sum, item) => sum + item.answers.length,
            0,
          )}
          durationSec={Math.max(
            0,
            Math.floor((Date.parse(flow.updatedAt) - Date.parse(flow.startedAt)) / 1000),
          )}
          currentUserId={me?.id}
        />
      );
    }

    const round = flow?.currentRound;
    if (!flow || !round) {
      return <Starting />;
    }
    const isLastRound = round.roundNumber >= flow.config.totalRounds;
    const header = { round: round.roundNumber, totalRounds: flow.config.totalRounds };

    if (round.phase === 'answer') {
      const mine = round.assignments.find((item) => item.playerId === me?.id);
      const sent = round.answers.some((item) => item.playerId === me?.id);
      const card = mine ? cardText(mine.card, locale) : null;
      return (
        <div className="mx-auto max-w-3xl space-y-4">
          <RoundHeader
            {...header}
            step="answer"
            heading={t('game.yourAnswer')}
            instruction={mine && !sent ? t('game.answerNow') : undefined}
            secondsLeft={secondsLeft(round.answerDeadline)}
            totalSeconds={flow.config.answerDurationSec}
          />
          {me && card ? (
            <AnswerStage
              key={round.roundNumber}
              title={card.title}
              situation={card.description}
              sent={sent}
              onSubmit={(text) => game.submitAnswer(me.id, text)}
            />
          ) : (
            <p role="status" className="text-secondary">{t('game.watching')}</p>
          )}
          <WhoIsReady
            stage="answer"
            players={flow.scoreboard.map((entry) => ({
              id: entry.playerId,
              name: nameOf(entry.playerId),
              done: round.answers.some((item) => item.playerId === entry.playerId),
            }))}
          />
        </div>
      );
    }

    if (round.phase === 'review') {
      const items: ReviewItem[] = round.reviewAssignments
        .filter(
          (item) =>
            item.reviewerId === me?.id &&
            !round.ratings.some(
              (rating) =>
                rating.reviewerId === item.reviewerId && rating.answerId === item.answerId,
            ),
        )
        .flatMap((item) => {
          const answer = round.answers.find((entry) => entry.id === item.answerId);
          const card = round.assignments.find((entry) => entry.card.id === item.cardId)?.card;
          if (!answer || !card) return [];
          return [
            {
              answerId: answer.id,
              playerName: nameOf(answer.playerId),
              answer: answer.translations?.[locale] ?? answer.text,
              question: cardText(card, locale).description,
              max: {
                honesty: card.honesty,
                justice: card.justice,
                responsibility: card.responsibility,
              },
            },
          ];
        });
      const reviewers = [...new Set(round.reviewAssignments.map((item) => item.reviewerId))];
      return (
        <div className="mx-auto max-w-3xl space-y-4">
          <RoundHeader
            {...header}
            step="review"
            heading={t('game.steps.review')}
            instruction={items.length ? t('game.reviewNow') : undefined}
            secondsLeft={secondsLeft(round.reviewDeadline)}
            totalSeconds={flow.config.reviewDurationSec}
          />
          {me && items.length ? (
            <ReviewStage
              key={round.roundNumber}
              items={items}
              onSubmit={(ratings) =>
                items.forEach((item) =>
                  game.submitRating(me.id, item.answerId, ratings[item.answerId]),
                )
              }
            />
          ) : (
            <p role="status" className="rounded-lg bg-muted p-4">{t('game.waitingRatings')}</p>
          )}
          <WhoIsReady
            stage="review"
            players={reviewers.map((id) => ({
              id,
              name: nameOf(id),
              done: round.ratedBy?.includes(id) ?? false,
            }))}
          />
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <RoundHeader
          {...header}
          step="results"
          heading={t('game.resultsTitle', { round: round.roundNumber })}
        />
        <ResultsStage
          results={[...round.scores]
            .sort((a, b) => b.totalPoints - a.totalPoints)
            .map((score) => ({
              playerId: score.playerId,
              playerName: nameOf(score.playerId),
              score: score.totalPoints,
              virtueScores: {
                honesty: score.honestyScore,
                justice: score.justiceScore,
                responsibility: score.responsibilityScore,
              },
            }))}
          isLastRound={isLastRound}
          isHost={isHost}
          onContinue={isLastRound ? () => setFinalOpen(true) : game.nextRound}
          currentUserId={me?.id}
        />
      </div>
    );
  };

  return (
    <AppLayout title={info.name}>
      <div className="mx-auto max-w-5xl space-y-4 px-3 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold sm:text-3xl">{info.name}</h1>
            <Badge tone={STATUS_TONES[info.status as keyof typeof STATUS_TONES] ?? 'success'}>
              {t(`rooms.status.${info.status.toLowerCase()}`)}
            </Badge>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              room.leaveRoom();
              void router.push('/rooms');
            }}
          >
            {t('rooms.leave')}
          </Button>
        </div>
        {error && <Alert>{errorText(error)}</Alert>}
        {content()}
      </div>
    </AppLayout>
  );
}

export const getServerSideProps = translationProps;
