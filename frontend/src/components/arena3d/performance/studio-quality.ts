export type StudioQuality =
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'ULTRA'
  | 'CINEMA';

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
  CINEMA: {
    dpr: 1.5,
    shadows: true,
    spotlights: 6,
  },
} as const;

const levels: StudioQuality[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'ULTRA',
  'CINEMA',
];

export function lowerQuality(
  quality: StudioQuality,
): StudioQuality {
  const index = levels.indexOf(quality);

  return levels[Math.max(0, index - 1)];
}

export function higherQuality(
  quality: StudioQuality,
): StudioQuality {
  const index = levels.indexOf(quality);

  if (
    quality === 'ULTRA' ||
    quality === 'CINEMA'
  ) return quality;

  return levels[Math.min(2, index + 1)];
}
