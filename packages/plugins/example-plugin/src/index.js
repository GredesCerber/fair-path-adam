"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extraCardsPlugin = void 0;
var extraCards = [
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
exports.extraCardsPlugin = {
    key: 'extra-cards',
    description: 'Adds additional ethical dilemma cards to the deck.',
    onRegister: function (state) {
        return __assign(__assign({}, state), { pluginMeta: __assign(__assign({}, state.pluginMeta), { context: __assign(__assign({}, state.pluginMeta.context), { extraCardsLoaded: extraCards.length }) }) });
    },
    onAnswer: function (_a) {
        var state = _a.state, player = _a.player;
        if (!player) {
            return { state: state };
        }
        return {
            state: __assign(__assign({}, state), { pluginMeta: __assign(__assign({}, state.pluginMeta), { context: __assign(__assign({}, state.pluginMeta.context), { lastInfluencedPlayerId: player.id }) }) }),
        };
    },
    onEnd: function (_a) {
        var state = _a.state;
        // @todo: implement analytics export for plugin results.
        console.info('[extra-cards] game finished');
    },
};
