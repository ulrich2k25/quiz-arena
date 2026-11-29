import type {
  StudioPlayer,
} from '../players/studio-player-desks';

const names = [
  'NOVA',
  'ATLAS',
  'PLAYER',
  'PHOENIX',
  'OMEGA',
  'ECHO',
  'VIPER',
  'TITAN',
];

const colors = [
  '#34D399',
  '#A78BFA',
  '#22D3EE',
  '#F97316',
  '#FBBF24',
  '#F472B6',
  '#60A5FA',
  '#EF4444',
];

export function createPreviewPlayers(
  count: number,
): StudioPlayer[] {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 8
  ) {
    throw new RangeError(
      'Player count must be between 1 and 8.',
    );
  }

  return Array.from(
    { length: count },
    (_, index) => ({
      id: `preview-player-${index}`,
      nickname: names[index],
      score: (index + 1) * 100,
      color: colors[index],
      isBot: index !== 0,
      isConnected: true,
    }),
  );
}
