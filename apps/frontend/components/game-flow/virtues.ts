export const VIRTUES = ['honesty', 'justice', 'responsibility'] as const;

export type Virtue = (typeof VIRTUES)[number];
export type VirtueValues = Record<Virtue, number>;
