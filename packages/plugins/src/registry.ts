import type { GameEnginePlugin } from '@fairpath/game-engine';
import { extraCardsPlugin } from '@fairpath/example-plugin';

export const defaultPlugins: GameEnginePlugin[] = [extraCardsPlugin];

export const registerPlugin = (plugin: GameEnginePlugin): GameEnginePlugin[] => {
  return [...defaultPlugins, plugin];
};
