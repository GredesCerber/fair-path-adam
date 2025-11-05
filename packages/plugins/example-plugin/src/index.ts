import type { GameEnginePlugin } from '@fairpath/game-engine';
import type { Card, Choice } from '@fairpath/shared';

// Legacy card format for GameEngine plugin
type LegacyCard = Card & {
  title: string;
  body: string;
  locale: string;
  choices: Choice[];
};

const extraCards: LegacyCard[] = [
  {
    id: 'plugin-card-1',
    key: 'extra-honesty-wallet',
    title: 'Дополнительная честность',
    body: 'Ты нашел кошелек с деньгами. Что сделаешь?',
    locale: 'ru',
    category: 'HONESTY',
    difficulty: 1,
    tags: ['honesty', 'money'],
    impactHonesty: 3,
    impactFairness: 0,
    impactResponsibility: 1,
    pluginKey: 'extra-cards',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    choices: [
      {
        id: 'plugin-card-1-choice-1',
        label: 'Верну владельцу',
        explanation: 'Честность прежде всего',
        outcome: {
          honestyDelta: 3,
          reputationDelta: 2,
          description: 'Общественное признание',
        },
      },
      {
        id: 'plugin-card-1-choice-2',
        label: 'Заберу себе',
        explanation: 'Рискованная выгода',
        outcome: {
          honestyDelta: -3,
          reputationDelta: -2,
          description: 'Потеря доверия',
        },
      },
    ],
  },
];

export const extraCardsPlugin: GameEnginePlugin = {
  key: 'extra-cards',
  description: 'Adds additional ethical dilemma cards to the deck.',
  onRegister(state) {
    return {
      ...state,
      pluginMeta: {
        ...state.pluginMeta,
        context: {
          ...state.pluginMeta.context,
          extraCardsLoaded: extraCards.length,
        },
      },
    };
  },
  onAnswer({ state, player }) {
    if (!player) {
      return { state };
    }

    return {
      state: {
        ...state,
        pluginMeta: {
          ...state.pluginMeta,
          context: {
            ...state.pluginMeta.context,
            lastInfluencedPlayerId: player.id,
          },
        },
      },
    };
  },
  onEnd({ state }) {
    // @todo: implement analytics export for plugin results.
    console.info('[extra-cards] game finished');
  },
};
