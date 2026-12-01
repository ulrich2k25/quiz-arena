'use client';

import { useEffect, useRef } from 'react';
import { arenaAudio } from '@/lib/audio/arena-audio-engine';

import {
  arenaAudioDirector,
} from '@/lib/audio/arena-audio-director';

import {
  arenaVoice,
} from '@/lib/audio/arena-voice-engine';

import type {
  PublicGameState,
  GameAnswerEvent,
  Language,
} from '@/lib/types';

interface LiveGameAudioOptions {
  game: PublicGameState;
  language: Language;
  enabled: boolean;
  connected: boolean;
  lastAnswer: GameAnswerEvent | null;
  serverOffset: number;
}

export function useLiveGameAudio({
  game,
  language,
  enabled,
  connected,
  lastAnswer,
  serverOffset,
}: LiveGameAudioOptions) {
  const previous =
    useRef<PublicGameState | null>(null);

  const prefix = game.matchId;

  const audible =
    enabled && connected && !game.isPaused;

  useEffect(() => {
    arenaAudioDirector.reset();

    return () => {
      arenaAudioDirector.setEnabled(false);
      arenaAudioDirector.reset();
    };
  }, [prefix]);

  useEffect(() => {
    arenaAudioDirector.setLanguage(language);
    arenaAudioDirector.setEnabled(audible);
  }, [language, audible]);

  useEffect(() => {
    if (
      !enabled ||
      !connected ||
      game.isPaused ||
      game.phase !== 'FINISHED'
    ) {
      arenaAudio.stopFinalMusic();
      return;
    }

    void arenaAudio.startFinalMusic(prefix);

    return () => {
      arenaAudio.stopFinalMusic();
    };

  }, [
    enabled,
    connected,
    game.isPaused,
    game.phase,
    prefix,
  ]);


  useEffect(() => {
    if (
      !audible ||
      game.phase === 'FINISHED' ||
      game.phase === 'ANSWERING' ||
      game.phase === 'ROUND_RESULT'
    ) {
      arenaAudio.stopLobbyMusic();
      arenaAudio.stopBackgroundAmbience();
      return;
    }

    arenaAudio.startBackgroundAmbience();

  }, [audible, game.phase]);

  useEffect(() => {
    const before = previous.current;

    previous.current = game;

    if (!audible) return;

    const changed =
      !before ||
      before.matchId !== game.matchId ||
      before.phase !== game.phase ||
      before.question?.id !== game.question?.id;

    if (game.phase === 'COUNTDOWN') {
      if (changed) {
        arenaAudioDirector.handleEvent('WELCOME', {
          eventId: `${prefix}:welcome`,
        });
      }

      return;
    }

    const player = game.leaderboard.find(
      item => item.playerId === game.activePlayerId,
    );

    if (game.phase === 'ANSWERING' && player) {
      arenaAudioDirector.handleEvent(
        'BUZZ_ACCEPTED',
        {
          eventId:
            `${prefix}:${game.question?.id}:buzz:${player.playerId}`,
          player: player.nickname,
        },
      );



      return;
    }

    arenaAudioDirector.handleEvent('SUSPENSE_STOP');

    if (game.phase === 'FINISHED') {
      if (game.mode === 'SOLO_TRAINING') {
        const player = game.leaderboard[0];

        arenaAudioDirector.handleEvent(
          'TRAINING_FINISHED',
          {
            eventId: `${prefix}:training-finished`,
            player: player?.nickname,
            score: player?.score ?? 0,
            correctAnswers: player?.correctAnswers ?? 0,
            totalQuestions: game.totalQuestions,
          },
        );

        return;
      }

      const winner = game.winners[0];

      if (winner) {
        arenaAudioDirector.handleEvent(
          'VICTORY',
          {
            eventId: `${prefix}:victory`,
            player: winner.nickname,
            score: winner.score,
            winners: game.winners.map(
              item => item.nickname,
            ),
          },
        );
      }

      return;
    }

    const answer =
      lastAnswer &&
      lastAnswer.gameQuestionId === game.question?.id &&
      lastAnswer.version <= game.version
        ? lastAnswer
        : null;

    if (
      answer &&
      (
        changed ||
        answer.version === game.version
      )
    ) {
      arenaAudioDirector.handleEvent(
        answer.isCorrect
          ? 'CORRECT'
          : 'INCORRECT',
        {
          eventId:
            `${prefix}:answer:${answer.gameQuestionId}:${answer.playerId}`,
          player: answer.nickname,
          points: answer.points,
          score: answer.score,
        },
      );
    }

    if (game.phase === 'ROUND_RESULT' && changed) {
      if (
        game.roundResult?.reason === 'BUZZ_TIMEOUT'
      ) {
        arenaAudioDirector.handleEvent(
          'TIMEOUT',
          {
            eventId:
              `${prefix}:${game.question?.id}:timeout`,
          },
        );
      }

      return;
    }

    if (game.phase === 'BUZZ_OPEN' && changed) {
      if (before?.phase === 'ANSWERING') {
        if (!answer || answer.version !== game.version) {
          arenaAudioDirector.handleEvent(
            'TIMEOUT',
            {
              eventId:
                `${prefix}:timeout:${game.version}`,
            },
          );
        }

        return;
      }

      arenaAudioDirector.handleEvent(
        game.tieBreak ? 'TIE_BREAK' : 'BUZZ_OPEN',
        {
          eventId:
            `${prefix}:open:${game.question?.id}`,
        },
      );
    }
  }, [game, audible, lastAnswer, prefix]);

  useEffect(() => {
    if (
      !audible ||
      game.phase !== 'COUNTDOWN' ||
      game.phaseEndsAt === null
    ) return;

    const deadline = game.phaseEndsAt;

    const tick = () => {
      const remaining = Math.ceil(
        (
          deadline -
          (Date.now() + serverOffset)
        ) / 1000,
      );

      if (remaining < 1 || remaining > 3) return;

      arenaAudioDirector.handleEvent(
        'COUNTDOWN',
        {
          eventId:
            `${prefix}:countdown:${remaining}`,
        },
      );
    };

    tick();

    const timer = window.setInterval(tick, 100);

    return () => window.clearInterval(timer);
  }, [
    audible,
    game.phase,
    game.phaseEndsAt,
    serverOffset,
    prefix,
  ]);

  useEffect(() => {
    if (
      !audible ||
      game.phase !== 'ANSWERING' ||
      game.phaseEndsAt === null
    ) {
      arenaAudio.stopSuspense();
      return;
    }

    const deadline = game.phaseEndsAt;
    const duration = Math.max(
      1,
      game.answerTimeSeconds * 1000
    );

    const tick = () => {
      const remaining =
        deadline - (Date.now() + serverOffset);

      if (remaining <= 0) {
        arenaAudio.stopSuspense();
        return;
      }

      const progress = Math.max(
        0,
        Math.min(1, 1 - remaining / duration)
      );

      arenaAudio.updateHeartbeat(progress);
    };

    tick();

    const timer = window.setInterval(tick, 100);

    return () => {
      window.clearInterval(timer);
      arenaAudio.stopSuspense();
    };

  }, [
    audible,
    game.phase,
    game.phaseEndsAt,
    game.answerTimeSeconds,
    game.activePlayerId,
    game.question?.id,
    serverOffset,
  ]);

  useEffect(() => {
    if (!audible) {
      arenaVoice.stop();
    }
  }, [audible]);
}
