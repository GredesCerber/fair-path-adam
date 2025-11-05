import { GameEngine } from '@fairpath/game-engine';
import { defaultPlugins } from '@fairpath/plugins';
import type {
  Card as SharedCard,
  CardTranslation,
  Choice,
  ChoiceOutcome,
  GameState,
} from '@fairpath/shared';
import { listCards } from './cardService';
import { getRoomById } from './roomService';

const MAX_CARDS_PER_SESSION = Number(process.env.GAME_SESSION_CARD_LIMIT ?? 24);

type EngineCard = SharedCard & {
  choices: Choice[];
};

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
    throw Object.assign(new Error('room_not_found'), {
      statusCode: 404,
      code: 'room_not_found',
    });
  }

  const cards = await resolveDeck();
  if (cards.length === 0) {
    throw Object.assign(new Error('no_cards_available'), {
      statusCode: 500,
      code: 'no_cards_available',
    });
  }

  const engine = new GameEngine({
    room,
    players: room.players,
    cards,
    plugins: defaultPlugins,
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

export function submitChoiceForRoom(
  roomId: string,
  playerId: string,
  choiceId: string,
): GameState {
  const session = sessions.get(roomId);
  if (!session) {
    throw Object.assign(new Error('game_not_started'), {
      statusCode: 409,
      code: 'game_not_started',
    });
  }

  session.engine.submitAnswer(playerId, choiceId);
  session.engine.evaluateVote();
  return session.engine.getState();
}

export function disposeGameSession(roomId: string): void {
  sessions.delete(roomId);
}

type CardRecord = Omit<
  SharedCard,
  'payload' | 'translations' | 'createdAt' | 'updatedAt'
> & {
  payload?: Record<string, unknown> | null;
  translations: Array<
    Pick<CardTranslation, 'id' | 'cardId' | 'locale' | 'title' | 'body'> & {
      createdAt?: string | Date;
      updatedAt?: string | Date;
    }
  >;
  createdAt: string | Date;
  updatedAt: string | Date;
};

async function resolveDeck(): Promise<EngineCard[]> {
  const rawCards = (await listCards()) as CardRecord[];
  const shuffled = shuffle(rawCards).slice(0, MAX_CARDS_PER_SESSION);
  return shuffled.map(toSharedCard);
}

function toSharedCard(card: CardRecord): EngineCard {
  const tags = Array.isArray(card.tags) ? card.tags : [];
  const payload =
    card && typeof card.payload === 'object' && card.payload !== null
      ? (card.payload as Record<string, unknown>)
      : ({} as Record<string, unknown>);

  const translations = Array.isArray(card.translations)
    ? card.translations
    : [];
  const preferredTranslation =
    translations.find((item) => item.locale?.startsWith('ru')) ??
    translations[0];

  const safeLocale =
    typeof preferredTranslation?.locale === 'string'
      ? preferredTranslation.locale
      : 'ru';
  const title = preferredTranslation?.title?.trim()
    ? preferredTranslation.title
    : card.key;
  const body = preferredTranslation?.body?.trim()
    ? preferredTranslation.body
    : card.key;

  const rawGuidance =
    typeof (payload as { guidance?: unknown }).guidance === 'string'
      ? (payload as { guidance: string }).guidance
      : undefined;
  const guidance = rawGuidance ?? body;

  const fallbackSkip = safeLocale.startsWith('ru')
    ? 'Пропустить ситуацию без действий'
    : 'Skip without action';

  const impactHonesty =
    typeof card.impactHonesty === 'number' ? card.impactHonesty : 0;
  const impactFairness =
    typeof card.impactFairness === 'number' ? card.impactFairness : 0;
  const impactResponsibility =
    typeof card.impactResponsibility === 'number'
      ? card.impactResponsibility
      : 0;
  const reputationSwing = Math.round(
    (impactFairness + impactResponsibility) / 2,
  );

  const positiveOutcome: ChoiceOutcome = {
    honestyDelta: impactHonesty,
    fairnessDelta: impactFairness,
    responsibilityDelta: impactResponsibility,
    reputationDelta: Math.max(0, reputationSwing),
    description: guidance,
  };

  const negativeOutcome: ChoiceOutcome = {
    honestyDelta: -Math.max(1, Math.abs(impactHonesty || 1)),
    fairnessDelta: -Math.max(0, Math.abs(impactFairness)),
    responsibilityDelta: -Math.max(0, Math.abs(impactResponsibility)),
    reputationDelta: -Math.max(1, Math.abs(reputationSwing || 1)),
    description: fallbackSkip,
  };

  const positiveLabel = safeLocale.startsWith('ru') ? 'Реагировать' : 'Respond';
  const negativeLabel = safeLocale.startsWith('ru') ? 'Пропустить' : 'Skip';

  const safeTranslations: CardTranslation[] =
    translations.length > 0
      ? translations.map((translation) => ({
          id: translation.id,
          cardId: translation.cardId,
          locale:
            typeof translation.locale === 'string'
              ? translation.locale
              : safeLocale,
          title: translation.title?.trim() ? translation.title : title,
          body: translation.body?.trim() ? translation.body : body,
          createdAt:
            translation.createdAt instanceof Date
              ? translation.createdAt.toISOString()
              : (translation.createdAt ?? new Date().toISOString()),
          updatedAt:
            translation.updatedAt instanceof Date
              ? translation.updatedAt.toISOString()
              : (translation.updatedAt ?? new Date().toISOString()),
        }))
      : [
          {
            id: `${card.id}-fallback`,
            cardId: card.id,
            locale: safeLocale,
            title,
            body,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ];

  const createdAt =
    card.createdAt instanceof Date
      ? card.createdAt.toISOString()
      : (card.createdAt as string);
  const updatedAt =
    card.updatedAt instanceof Date
      ? card.updatedAt.toISOString()
      : (card.updatedAt as string);

  return {
    id: card.id,
    key: card.key,
    category: card.category,
    difficulty: typeof card.difficulty === 'number' ? card.difficulty : 1,
    pluginKey: card.pluginKey ?? undefined,
    tags,
    impactHonesty,
    impactFairness,
    impactResponsibility,
    imageUrl: card.imageUrl ?? undefined,
    payload,
    createdAt,
    updatedAt,
    translations: safeTranslations,
    choices: [
      {
        id: `${card.id}:engage`,
        label: positiveLabel,
        explanation: guidance,
        outcome: positiveOutcome,
      },
      {
        id: `${card.id}:skip`,
        label: negativeLabel,
        explanation: fallbackSkip,
        outcome: negativeOutcome,
      },
    ],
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
