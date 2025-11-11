export interface FeatureFlag {
  key: string;
  description: string;
  enabled: boolean;
}

export const featureFlags: FeatureFlag[] = [
  {
    key: 'plugins.extraCards',
    description: 'Enables additional honesty challenge cards from plugins.',
    enabled: true,
  },
  {
    key: 'ui.experimentalVotingPanel',
    description: 'Activates the experimental voting panel layout.',
    enabled: false,
  },
  {
    key: 'ui.roomUiV2',
    description: 'Enables the redesigned room layout and player experience.',
    enabled: false,
  },
];

export const isFeatureEnabled = (key: string): boolean =>
  featureFlags.some((flag) => flag.key === key && flag.enabled);
