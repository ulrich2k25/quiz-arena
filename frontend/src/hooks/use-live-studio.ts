'use client';

import { useEffect, useMemo, useState } from 'react';

import {
  createStudioPlayers,
  getStudioPlayerOrder,
  getStudioCameraMode,
  getStudioAccentColor,
  getStudioPhaseLabel,
} from '@/lib/game/studio-game-adapter';

import type {
  PublicGameState,
  LobbyState,
  GameAnswerEvent,
  Language,
} from '@/lib/types';

interface UseLiveStudioOptions {
  game: PublicGameState;
  lobby: LobbyState | null;
  currentPlayerId: string | null;
  lastAnswer: GameAnswerEvent | null;
  language: Language;
}

export function useLiveStudio({
  game,
  lobby,
  currentPlayerId,
  lastAnswer,
  language,
}: UseLiveStudioOptions) {
  const playerOrder = useMemo(
    () => getStudioPlayerOrder(lobby, game),
    [lobby, game],
  );

  const players = useMemo(
    () => createStudioPlayers(
      game,
      playerOrder,
      lastAnswer,
    ),
    [game, playerOrder, lastAnswer],
  );

  const [screenShot, setScreenShot] = useState<
    string | null
  >(null);

  const questionId = game.question?.id ?? null;

  useEffect(() => {
    if (!questionId) return;

    setScreenShot(questionId);

    const timer = window.setTimeout(
      () => setScreenShot(null),
      1300,
    );

    return () => window.clearTimeout(timer);
  }, [questionId, game.matchId]);

  const cameraMode =
    game.phase === 'BUZZ_OPEN' &&
    !game.isPaused &&
    !game.tieBreak &&
    questionId !== null &&
    screenShot === questionId &&
    game.attemptedPlayerIds.length === 0
      ? 'SCREEN'
      : getStudioCameraMode(
          game,
          currentPlayerId,
        );

  const accentColor =
    getStudioAccentColor(game);

  const phaseLabel =
    getStudioPhaseLabel(game, language);

  return {
    players,
    cameraMode,
    accentColor,
    phaseLabel,
    activePlayerId:
      game.activePlayerId ??
      (
        game.phase === 'ROUND_RESULT'
          ? game.roundResult?.playerId ?? null
          : null
      ),
    currentPlayerId,
  };
}
