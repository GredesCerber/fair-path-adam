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
];

export const isFeatureEnabled = (key: string): boolean =>
  featureFlags.some((flag) => flag.key === key && flag.enabled);
