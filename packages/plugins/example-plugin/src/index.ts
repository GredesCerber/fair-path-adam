import type { GameEnginePlugin } from '@fairpath/game-engine';
import type { Card } from '@fairpath/shared';

const extraCards: Card[] = [
  {
    id: 'plugin-card-1',
    title: 'Дополнительная честность',
    body: 'Ты нашел кошелек с деньгами. Что сделаешь?',
    locale: 'ru',
    tags: ['honesty', 'money'],
    pluginKey: 'extra-cards',
    choices: [
      {
        id: 'plugin-card-1-choice-1',
        label: 'Верну владельцу',
        explanation: 'Честность прежде всего',
        outcome: {
          honestyDelta: 3,
          reputationDelta: 2,
          description: 'Общественное признание'
        }
      },
      {
        id: 'plugin-card-1-choice-2',
        label: 'Заберу себе',
        explanation: 'Рискованная выгода',
        outcome: {
          honestyDelta: -3,
          reputationDelta: -2,
          description: 'Потеря доверия'
        }
      }
    ]
  }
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
          extraCardsLoaded: extraCards.length
        }
      }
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
            lastInfluencedPlayerId: player.id
          }
        }
      }
    };
  },
  onEnd({ state }) {
    // @todo: implement analytics export for plugin results.
    console.info('[extra-cards] game finished');
  }
};
