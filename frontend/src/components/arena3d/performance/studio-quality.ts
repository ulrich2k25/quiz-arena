export type StudioQuality =
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'ULTRA';

export const QUALITY_SETTINGS = {
  LOW: {
    dpr: 0.75,
    shadows: false,
    spotlights: 2,
  },
  MEDIUM: {
    dpr: 1,
    shadows: false,
    spotlights: 4,
  },
  HIGH: {
    dpr: 1.5,
    shadows: true,
    spotlights: 6,
  },
  ULTRA: {
    dpr: 2,
    shadows: true,
    spotlights: 6,
  },
} as const;

const levels: StudioQuality[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'ULTRA',
];

export function lowerQuality(
  quality: StudioQuality,
): StudioQuality {
  const index = levels.indexOf(quality);

  return levels[Math.max(0, index - 1)];
}
