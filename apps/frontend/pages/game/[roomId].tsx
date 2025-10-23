import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GameState, PlayerState, Vote } from '@fairpath/shared/types/game';
import { socketClient } from '../../lib/socket';
import { Board } from '../../components/Board';
import { Dice } from '../../components/Dice';
import { PlayerToken } from '../../components/PlayerToken';
import { EventModal } from '../../components/EventModal';
import { VotingPanel } from '../../components/VotingPanel';
import { Chat } from '../../components/Chat';
import { Lobby } from '../../components/Lobby';

export default function GameRoom() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const { roomId } = router.query;
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentPlayer, setCurrentPlayer] = useState<PlayerState | null>(null);
  const [votes, setVotes] = useState<Vote[]>([]);

  useEffect(() => {
    if (!roomId) return;

    socketClient.emit('joinRoom', { roomId });
    socketClient.on('syncState', (state: GameState) => {
      setGameState(state);
      const activeId = state.turn.order[state.turn.index];
      const player = state.players.find((p) => p.id === activeId) || null;
      setCurrentPlayer(player);
    });
    socketClient.on('voteUpdated', (payload: Vote[]) => setVotes(payload));

    return () => {
      socketClient.emit('leaveRoom', { roomId });
      socketClient.off('syncState');
      socketClient.off('voteUpdated');
    };
  }, [roomId]);

  const showLobby = useMemo(() => gameState?.lifecycle.state === 'LOBBY', [gameState?.lifecycle.state]);

  if (!gameState) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>{t('game.loading')}</p>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen grid-cols-1 gap-6 bg-slate-950 p-6 text-slate-100 lg:grid-cols-[2fr_1fr]">
      <section className="space-y-4">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">{gameState.room.name}</h1>
          <p className="text-sm text-slate-300">
            {t('game.stateLabel', { state: gameState.lifecycle.state.toLowerCase() })}
          </p>
        </header>
        {showLobby ? (
          <Lobby players={gameState.players} roomCode={gameState.room.id} />
        ) : (
          <div className="grid grid-cols-[3fr_1fr] gap-6">
            <div className="space-y-6">
              <Board board={gameState.board} players={gameState.players} tokensComponent={PlayerToken} />
              <EventModal
                activeCard={gameState.currentCard || null}
                onSubmitAnswer={(choiceId) => socketClient.emit('submitAnswer', { roomId, choiceId })}
              />
            </div>
            <aside className="space-y-6">
              <Dice
                disabled={currentPlayer?.id !== socketClient.id}
                onRoll={() => socketClient.emit('rollDice', { roomId })}
              />
              <VotingPanel
                lifecycle={gameState.lifecycle}
                votes={votes}
                onVote={(choiceId) => socketClient.emit('voteAnswer', { roomId, choiceId })}
              />
            </aside>
          </div>
        )}
      </section>
      <aside>
        <Chat roomId={String(roomId)} />
      </aside>
    </main>
  );
}

export async function getServerSideProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common']))
    }
  };
}
