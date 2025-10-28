import { GameEngine } from '@fairpath/game-engine';
import { defaultPlugins } from '@fairpath/plugins';
import type { Card as SharedCard, GameState, ChoiceOutcome } from '@fairpath/shared';
import { listCards } from './cardService';
import { getRoomById } from './roomService';

const MAX_CARDS_PER_SESSION = Number(process.env.GAME_SESSION_CARD_LIMIT ?? 24);

type GameEngineSession = {
  engine: GameEngine;
};

const sessions = new Map<string, GameEngineSession>();

export async function startGameSession(roomId: string): Promise<GameState> {
  const existing = sessions.get(roomId);
  if (existing) {
    return existing.engine.getState();
  }

  const room = await getRoomById(roomId);
  if (!room) {
    throw Object.assign(new Error('room_not_found'), { statusCode: 404, code: 'room_not_found' });
  }

  const cards = await resolveDeck();
  if (cards.length === 0) {
    throw Object.assign(new Error('no_cards_available'), { statusCode: 500, code: 'no_cards_available' });
  }

  const engine = new GameEngine({
    room,
    players: room.players,
    cards,
    plugins: defaultPlugins
  });

  const state = engine.startGame();
  sessions.set(roomId, { engine });
  return state;
}

export function getGameState(roomId: string): GameState | null {
  const session = sessions.get(roomId);
  return session ? session.engine.getState() : null;
}

export function hasGameSession(roomId: string): boolean {
  return sessions.has(roomId);
}

export function rollDiceForRoom(roomId: string, playerId: string): { value: number; state: GameState } {
  const session = sessions.get(roomId);
  if (!session) {
    throw Object.assign(new Error('game_not_started'), { statusCode: 409, code: 'game_not_started' });
  }

  return session.engine.rollDice(playerId);
}

export function submitChoiceForRoom(roomId: string, playerId: string, choiceId: string): GameState {
  const session = sessions.get(roomId);
  if (!session) {
    throw Object.assign(new Error('game_not_started'), { statusCode: 409, code: 'game_not_started' });
  }

  session.engine.submitAnswer(playerId, choiceId);
  session.engine.evaluateVote();
  return session.engine.getState();
}

type CardRecord = {
  id: string;
  title: string;
  body: string;
  locale: string;
  pluginKey?: string | null;
  tags?: string | null;
  impactHonesty?: number | null;
  impactFairness?: number | null;
  impactResponsibility?: number | null;
  payload?: Record<string, unknown> | null;
};

async function resolveDeck(): Promise<SharedCard[]> {
  const rawCards = (await listCards()) as CardRecord[];
  const shuffled = shuffle(rawCards).slice(0, MAX_CARDS_PER_SESSION);
  return shuffled.map(toSharedCard);
}

function toSharedCard(card: CardRecord): SharedCard {
  const tags = typeof card.tags === 'string' && card.tags.trim().length > 0 ? card.tags.split(',').map((tag) => tag.trim()) : [];
  const payload = (card.payload ?? {}) as Record<string, unknown>;
  const guidance = typeof payload.guidance === 'string' ? payload.guidance : card.body;
  const fallbackSkip = card.locale.startsWith('ru') ? 'Пропустить ситуацию без действий' : 'Skip without action';

  const impactHonesty = card.impactHonesty ?? 0;
  const impactFairness = card.impactFairness ?? 0;
  const impactResponsibility = card.impactResponsibility ?? 0;
  const reputationSwing = Math.round((impactFairness + impactResponsibility) / 2);

  const positiveOutcome: ChoiceOutcome = {
    honestyDelta: impactHonesty,
    fairnessDelta: impactFairness,
    responsibilityDelta: impactResponsibility,
    reputationDelta: Math.max(0, reputationSwing),
    description: guidance
  };

  const negativeOutcome: ChoiceOutcome = {
    honestyDelta: -Math.max(1, Math.abs(impactHonesty || 1)),
    fairnessDelta: -Math.max(0, Math.abs(impactFairness)),
    responsibilityDelta: -Math.max(0, Math.abs(impactResponsibility)),
    reputationDelta: -Math.max(1, Math.abs(reputationSwing || 1)),
    description: fallbackSkip
  };

  const positiveLabel = card.locale.startsWith('ru') ? 'Реагировать' : 'Respond';
  const negativeLabel = card.locale.startsWith('ru') ? 'Пропустить' : 'Skip';

  return {
    id: card.id,
    title: card.title,
    body: card.body,
    pluginKey: card.pluginKey ?? undefined,
    choices: [
      {
        id: `${card.id}:engage`,
        label: positiveLabel,
        explanation: guidance,
        outcome: positiveOutcome
      },
      {
        id: `${card.id}:skip`,
        label: negativeLabel,
        explanation: fallbackSkip,
        outcome: negativeOutcome
      }
    ],
    tags,
    locale: card.locale
  };
}

function shuffle<T>(items: T[]): T[] {
  const array = [...items];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
