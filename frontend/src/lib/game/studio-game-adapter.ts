import type {
  PublicGameState,
  LobbyState,
  GameAnswerEvent,
  Language,
} from '@/lib/types';

import type {
  StudioPlayer,
} from '@/components/arena3d/players/studio-player-desks';

import type {
  StudioCameraMode,
} from '@/components/arena3d/camera/studio-camera-director';

export function createStudioPlayers(
  game: PublicGameState,
  playerOrder: string[],
  lastAnswer?: GameAnswerEvent | null,
): StudioPlayer[] {
  const players = new Map(
    game.leaderboard.map(player => [
      player.playerId,
      player,
    ]),
  );

  const orderedIds = [
    ...new Set([
      ...playerOrder,
      ...game.leaderboard
        .map(player => player.playerId),
    ]),
  ];

  return orderedIds.flatMap(id => {
    const player = players.get(id);

    if (!player) return [];

    const answerIsCurrent =
      lastAnswer?.gameQuestionId ===
        game.question?.id &&
      lastAnswer?.playerId === id &&
      lastAnswer?.version === game.version;

    const won =
      game.phase === 'FINISHED' &&
      game.winners.some(
        winner => winner.playerId === id,
      );

    const avatarState =
      won
        ? 'CELEBRATING'
        : game.phase === 'ROUND_RESULT' &&
          game.roundResult?.playerId === id
          ? game.roundResult.isCorrect
            ? 'CELEBRATING'
            : 'DISAPPOINTED'
          : game.activePlayerId === id
            ? 'ACTIVE'
            : answerIsCurrent && lastAnswer
              ? lastAnswer.isCorrect
                ? 'CELEBRATING'
                : 'DISAPPOINTED'
              : 'IDLE';

    return [{
      id,
      nickname: player.nickname,
      score: player.score,
      color: player.color ?? '#8B5CF6',
      isBot: player.type === 'BOT',
      avatar: player.avatar,
      isConnected: player.isConnected,
      avatarState,
    }];
  });
}

export function getStudioPlayerOrder(
  lobby: LobbyState | null,
  game: PublicGameState,
): string[] {
  return lobby?.players.map(player => player.id)
    ?? game.leaderboard
      .map(player => player.playerId)
      .sort();
}

export function getStudioCameraMode(
  game: PublicGameState,
  currentPlayerId: string | null,
): StudioCameraMode {
  if (game.phase === 'COUNTDOWN') {
    return 'INTRO';
  }

  if (game.phase === 'FINISHED') {
    return game.mode === 'SOLO_TRAINING'
      ? 'BROADCAST'
      : 'VICTORY';
  }

  if (
    game.phase === 'ANSWERING' &&
    game.activePlayerId
  ) {
    return game.activePlayerId === currentPlayerId
      ? 'PLAYER'
      : 'FOCUS';
  }

  if (game.phase === 'ROUND_RESULT') {
    return game.roundResult?.isCorrect === true &&
      game.roundResult.playerId
      ? 'RESULT'
      : 'BROADCAST';
  }

  if (game.tieBreak) {
    return 'FINALISTS';
  }

  if (game.phase === 'BUZZ_OPEN') {
    return currentPlayerId
      ? 'PLAYER'
      : 'BROADCAST';
  }

  return 'BROADCAST';
}

export function getStudioAccentColor(
  game: PublicGameState,
): string {
  switch (game.phase) {
    case 'COUNTDOWN':
      return '#A78BFA';

    case 'BUZZ_OPEN':
      return game.tieBreak
        ? '#FBBF24'
        : '#22D3EE';

    case 'ANSWERING':
      return game.leaderboard.find(
        player =>
          player.playerId === game.activePlayerId,
      )?.color ?? '#FBBF24';

    case 'ROUND_RESULT':
      return game.roundResult?.isCorrect === true
        ? '#22C55E'
        : game.roundResult?.isCorrect === false
          ? '#EF4444'
          : '#FBBF24';

    case 'FINISHED':
      return game.mode === 'SOLO_TRAINING'
        ? '#22D3EE'
        : '#FBBF24';

    default:
      return '#8B5CF6';
  }
}

const phaseLabels = {
  fr: {
    LOBBY: 'BIENVENUE DANS L’ARÈNE',
    COUNTDOWN: 'PRÉPAREZ-VOUS',
    BUZZ_OPEN: 'À VOS BUZZERS',
    ANSWERING: 'À VOUS DE JOUER',
    ROUND_RESULT: 'RÉSULTAT',
    FINISHED: 'CLASSEMENT FINAL',
  },
  en: {
    LOBBY: 'WELCOME TO THE ARENA',
    COUNTDOWN: 'GET READY',
    BUZZ_OPEN: 'BUZZERS OPEN',
    ANSWERING: 'YOUR TURN',
    ROUND_RESULT: 'ROUND RESULT',
    FINISHED: 'FINAL RANKING',
  },
  de: {
    LOBBY: 'WILLKOMMEN IN DER ARENA',
    COUNTDOWN: 'MACHT EUCH BEREIT',
    BUZZ_OPEN: 'BUZZER FREIGEGEBEN',
    ANSWERING: 'DU BIST DRAN',
    ROUND_RESULT: 'ERGEBNIS',
    FINISHED: 'ENDPLATZIERUNG',
  },
} as const;

export function getStudioPhaseLabel(
  game: PublicGameState,
  language: Language,
): string {
  return phaseLabels[language][game.phase];
}
