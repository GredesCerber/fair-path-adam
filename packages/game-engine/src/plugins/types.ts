import type {
  Card,
  Choice,
  GameState,
  PlayerState,
  Vote,
} from '@fairpath/shared';

export type PluginHookContext = {
  state: GameState;
  player?: PlayerState;
  card?: Card;
  choice?: Choice;
  votes?: Vote[];
};

export interface GameEnginePlugin {
  key: string;
  description: string;
  onRegister?(state: GameState): GameState;
  onMove?(context: PluginHookContext): PluginHookContext | void;
  onAnswer?(context: PluginHookContext): PluginHookContext | void;
  onVote?(context: PluginHookContext): PluginHookContext | void;
  onEnd?(context: PluginHookContext): void;
}
