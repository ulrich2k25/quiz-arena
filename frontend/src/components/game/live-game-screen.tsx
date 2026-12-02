'use client';

import {
  useMemo,
  useRef,
  useState,
  useEffect,
} from 'react';

import {
  useReducedMotion,
} from 'motion/react';

import dynamic from 'next/dynamic';

import {
  Maximize,
  Minimize,
} from 'lucide-react';

import {
  useFullscreen,
} from '@/hooks/use-fullscreen';


import { useCallback } from 'react';

import {
  ArenaErrorBoundary,
} from '@/components/arena3d/arena-error-boundary';

import {
  WebGLGuard,
} from '@/components/arena3d/webgl-guard';

import { useTranslations } from 'next-intl';


import {
  Volume2,
  VolumeX,
  LogOut,
  Trophy,
  WifiOff,
  Monitor,
  Settings,
  LoaderCircle,
  Pause,
  Play,
} from 'lucide-react';

import {
  motion,
  AnimatePresence,
} from 'motion/react';

import { GameTimer } from './game-timer';
import { GameTrainingSummary } from './game-training-summary';
import { GameBuzzer } from './game-buzzer';
import { GameQuestionCard } from './game-question-card';
import { GameAnswerGrid } from './game-answer-grid';
import { GamePlayerPodium } from './game-player-podium';
import { ArenaStageBackground } from './arena-stage-background';

import {
  useLiveStudio,
} from '@/hooks/use-live-studio';

import {
  useLiveGameAudio,
} from '@/hooks/use-live-game-audio';

import {
  useStudioQuality,
} from '@/components/arena3d/performance/use-studio-quality';

import type {
  StudioPerformanceMetrics,
} from '@/components/arena3d/performance/studio-performance-monitor';

import {
  getLiveGameLabels,
} from '@/lib/game/live-game-labels';

import {
  arenaAudioDirector,
} from '@/lib/audio/arena-audio-director';

import type {
  PublicGameState,
  LobbyState,
  GameBuzzEvent,
  GameAnswerEvent,
  GameCommandResponse,
  GameSession,
  GameStartResponse,
  Language,
} from '@/lib/types';

const ArenaScene = dynamic(
  () => import(
    '@/components/arena3d/arena-scene'
  ).then(module => module.ArenaScene),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full animate-pulse bg-[#070B18]" />
    ),
  },
);

interface LiveGameScreenProps {
  game: PublicGameState;
  lobby: LobbyState | null;
  session: GameSession;
  hostControls?: boolean;
  language: Language;
  connected: boolean;
  serverOffset: number;
  lastBuzz: GameBuzzEvent | null;
  lastAnswer: GameAnswerEvent | null;

  onBuzz: (
    questionId: string,
  ) => Promise<GameCommandResponse<GameBuzzEvent>>;

  onAnswer: (
    questionId: string,
    optionId: string,
  ) => Promise<GameCommandResponse<GameAnswerEvent>>;

  onPause: () => Promise<GameStartResponse>;
  onResume: () => Promise<GameStartResponse>;
  onReplay: () => Promise<GameStartResponse>;
  onNewConfiguration: () => void;
  onLeave: () => void;
}

export function LiveGameScreen({
  game,
  lobby,
  session,
  hostControls = false,
  language,
  connected,
  serverOffset,
  lastBuzz,
  lastAnswer,
  onBuzz,
  onAnswer,
  onPause,
  onResume,
  onReplay,
  onNewConfiguration,
  onLeave,
}: LiveGameScreenProps) {
  const t = getLiveGameLabels(language);

  const [largeStudioScreen, setLargeStudioScreen] =
    useState(false);

  useEffect(() => {
    const media = window.matchMedia(
      '(min-width: 1100px) and (orientation: landscape)',
    );

    const update = () =>
      setLargeStudioScreen(media.matches);

    update();

    media.addEventListener('change', update);

    return () =>
      media.removeEventListener('change', update);
  }, []);

  const isTraining = game.mode === 'SOLO_TRAINING';

  const reducedMotion = useReducedMotion();

  const isHost =
    hostControls || session.role === 'HOST';

  const isBroadcast =
    isHost && session.role !== 'PLAYER';

  const canControlGame =
    isHost || session.role === 'PLAYER';

  const [pausePending, setPausePending] =
    useState(false);

  const pauseLock = useRef(false);

  const [pauseError, setPauseError] =
    useState<string | null>(null);

  const [resumeSeconds, setResumeSeconds] =
    useState(3);

  const isPaused = game.isPaused;

  const isResuming =
    isPaused && game.resumeAt !== null;

  const canPause =
    canControlGame &&
    connected &&
    !isPaused &&
    game.phase !== 'LOBBY' &&
    game.phase !== 'FINISHED';

  useEffect(() => {
    if (game.resumeAt === null) return;

    const update = () => {
      setResumeSeconds(
        Math.max(
          0,
          Math.ceil(
            (
              game.resumeAt! -
              (Date.now() + serverOffset)
            ) / 1000,
          ),
        ),
      );
    };

    update();

    const timer = window.setInterval(update, 100);

    return () => window.clearInterval(timer);
  }, [game.resumeAt, serverOffset]);

  async function togglePause() {
    if (
      !canControlGame ||
      !connected ||
      pauseLock.current ||
      isResuming
    ) return;

    if (!isPaused && !canPause) return;

    pauseLock.current = true;
    setPausePending(true);
    setPauseError(null);

    try {
      const response = isPaused
        ? await onResume()
        : await onPause();

      if (!response.success) {
        setPauseError(t.pauseError);
      }
    } catch {
      setPauseError(t.pauseError);
    } finally {
      pauseLock.current = false;
      setPausePending(false);
    }
  }

  const [replaying, setReplaying] = useState(false);
  const replayLock = useRef(false);

  const [replayError, setReplayError] =
    useState<string | null>(null);

  async function handleReplay() {
    if (
      !canControlGame ||
      !connected ||
      game.phase !== 'FINISHED' ||
      replayLock.current
    ) return;

    replayLock.current = true;
    setReplaying(true);
    setReplayError(null);

    try {
      const response = await onReplay();

      if (!response.success) {
        setReplayError(t.replayError);
      }
    } catch {
      setReplayError(t.replayError);
    } finally {
      replayLock.current = false;
      setReplaying(false);
    }
  }

  useEffect(() => {
    if (game.phase !== 'FINISHED') {
      setReplayError(null);
    }
  }, [game.phase]);

  const [selectedAnswer, setSelectedAnswer] =
    useState<{
      questionId: string;
      optionId: string;
    } | null>(null);

  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  const [commandError, setCommandError] =
    useState<string | null>(null);

  const [soundEnabled, setSoundEnabled] =
    useState(false);

  const audioPreferenceKey =
    'quiz-arena:global-audio';

  useEffect(() => {
    let active = true;

    if (
      sessionStorage.getItem(
        audioPreferenceKey,
      ) !== 'enabled'
    ) return;

    void arenaAudioDirector.initialize()
      .then(success => {
        if (active && success) {
          setSoundEnabled(true);
        }
      });

    return () => {
      active = false;
    };
  }, [audioPreferenceKey]);

  const [immersive, setImmersive] =
    useState(true);

  const gameTranslations = useTranslations('Game');

  const {
    supported: fullscreenSupported,
    fullscreen,
    failed: fullscreenFailed,
    toggleFullscreen,
  } = useFullscreen();


  const [graphicsFailed, setGraphicsFailed] =
    useState(false);

  const handleGraphicsFailure = useCallback(() => {
    setGraphicsFailed(true);
    setImmersive(false);
  }, []);


  const [metrics, setMetrics] =
    useState<StudioPerformanceMetrics | null>(
      null,
    );

  const {
    quality,
    automatic,
    selectQuality,
  } = useStudioQuality(metrics);

  const currentPlayerId =
    session.role === 'PLAYER'
      ? session.playerId ?? null
      : null;

  const studio = useLiveStudio({
    game,
    lobby,
    currentPlayerId,
    lastAnswer,
    language,
  });

  const question = game.question;

  const selectedOptionId =
    selectedAnswer?.questionId === question?.id
      ? selectedAnswer?.optionId ?? null
      : null;

  const activePlayer = game.leaderboard.find(
    player =>
      player.playerId === game.activePlayerId,
  );

  const attempted =
    currentPlayerId !== null &&
    game.attemptedPlayerIds.includes(
      currentPlayerId,
    );

  const hasTurn =
    currentPlayerId !== null &&
    game.activePlayerId === currentPlayerId &&
    game.phase === 'ANSWERING';

  const tieBreak =
    game.phase !== 'FINISHED'
      ? game.tieBreak
      : null;

  const tieBreakEligible =
    !tieBreak ||
    (
      currentPlayerId !== null &&
      tieBreak.eligiblePlayerIds.includes(currentPlayerId)
    );

  const tieBreakFinalists = tieBreak
    ? game.leaderboard.filter(player =>
        tieBreak.eligiblePlayerIds.includes(player.playerId),
      )
    : [];

  const canBuzz =
    tieBreakEligible &&
    !isPaused &&
    connected &&
    currentPlayerId !== null &&
    game.phase === 'BUZZ_OPEN' &&
    !attempted &&
    !pending;

  const canAnswer =
    !isPaused &&
    connected &&
    hasTurn &&
    !pending;

  const currentAnswer =
    lastAnswer?.gameQuestionId === question?.id
      ? lastAnswer
      : null;

  const result =
    game.phase === 'ROUND_RESULT'
      ? game.roundResult
      : null;

  const incorrectOptionIds = useMemo<string[]>(
    () => [],
    [],
  );

  useEffect(() => {
    setCommandError(null);
  }, [question?.id, game.phase]);

  useLiveGameAudio({
    game,
    language,
    enabled: soundEnabled,
    connected,
    lastAnswer,
    serverOffset,
  });

  async function toggleAudio() {
    if (soundEnabled) {
      arenaAudioDirector.setEnabled(false);
      setSoundEnabled(false);

      sessionStorage.setItem(
        audioPreferenceKey,
        'disabled',
      );

      return;
    }

    arenaAudioDirector.setLanguage(language);
    arenaAudioDirector.activatePresenter();

    const success =
      await arenaAudioDirector.initialize();

    if (success) {
      arenaAudioDirector.setEnabled(true);
      setSoundEnabled(true);

      sessionStorage.setItem(
        audioPreferenceKey,
        'enabled',
      );
    } else {
      arenaAudioDirector.setEnabled(false);
    }
  }

  async function handleBuzz() {
    if (
      !canBuzz ||
      !question ||
      pendingRef.current
    ) return;

    pendingRef.current = true;
    setPending(true);
    setCommandError(null);

    try {
      const response = await onBuzz(question.id);

      if (!response.success) {
        setCommandError(t.commandError);
      }
    } catch {
      setCommandError(t.commandError);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  function selectAnswer(optionId: string) {
    if (!canAnswer || !question) return;

    setSelectedAnswer({
      questionId: question.id,
      optionId,
    });
  }

  async function handleAnswer(optionId: string) {
    if (
      !canAnswer ||
      !question ||
      pendingRef.current
    ) return;

    pendingRef.current = true;
    setPending(true);
    setCommandError(null);

    try {
      const response = await onAnswer(
        question.id,
        optionId,
      );

      if (!response.success) {
        setCommandError(t.commandError);
      }
    } catch {
      setCommandError(t.commandError);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  const buzzerStatus =
    isPaused
      ? 'LOCKED'
      : pending
      ? 'PENDING'
      : hasTurn
        ? 'ACCEPTED'
        : attempted
          ? 'ELIMINATED'
          : canBuzz
            ? 'READY'
            : 'LOCKED';

  const buzzerLabels = {
    READY: t.ready,
    LOCKED: tieBreakEligible
      ? t.locked
      : t.eliminated,
    PENDING: t.pending,
    ACCEPTED: t.accepted,
    ELIMINATED: t.eliminated,
  };

  return (
    <main
      data-mode={game.mode}
      data-phase={game.phase}
      data-has-turn={hasTurn}
      data-broadcast={
        isBroadcast &&
        !(isTraining && game.phase === 'FINISHED')
      }
      data-immersive={immersive}
      data-large-studio={largeStudioScreen}
      data-training={isTraining}
      className="qa-live relative isolate min-h-dvh bg-[#070B18] text-white"
    >

      {graphicsFailed && (
        <div
          role="status"
          className="fixed bottom-3 left-1/2 z-50 w-[90%] max-w-md -translate-x-1/2 rounded-xl border border-amber-400/30 bg-[#070B18]/95 p-3 text-center text-xs text-amber-200"
        >
          {gameTranslations('graphicsFallback')}
        </div>
      )}

      {/* Immersive environment */}

      <div
        aria-hidden="true"
        className="qa-studio-background pointer-events-none fixed inset-0 -z-10"
      >
        <ArenaStageBackground
          phase={game.phase}
          activePlayerColor={activePlayer?.color}
          result={
            result?.isCorrect === true
              ? 'correct'
              : result?.isCorrect === false
                ? 'incorrect'
                : null
          }
        />

        {immersive && (
          <ArenaErrorBoundary
            onFailure={handleGraphicsFailure}
          >
            <WebGLGuard
              onFailure={handleGraphicsFailure}
            >
              <ArenaScene
            question={
              largeStudioScreen &&
              game.phase !== 'FINISHED' &&
              game.phase !== 'COUNTDOWN'
                ? question
                : null
            }
            correctOptionId={
              game.phase === 'ROUND_RESULT'
                ? result?.correctOptionId ?? null
                : null
            }
            paused={isPaused}
            finalistIds={tieBreak?.eligiblePlayerIds}
            players={studio.players}
            finalLeaderboard={
              game.phase === 'FINISHED' && !isTraining
                ? game.leaderboard
                : undefined
            }
            pointsLabel={t.points}
            activePlayerId={studio.activePlayerId}
            currentPlayerId={studio.currentPlayerId}
            cameraMode={
              (
                game.mode === 'LOCAL' ||
                game.mode === 'SOLO_TRAINING' ||
                game.mode === 'SOLO_BATTLE'
              ) &&
              isBroadcast &&
              largeStudioScreen &&
              game.phase !== 'FINISHED' &&
              game.phase !== 'COUNTDOWN'
                ? 'PROJECTION'
                : game.mode === 'ONLINE' &&
                  largeStudioScreen &&
                  game.phase === 'BUZZ_OPEN'
                  ? 'ONLINE_DESKTOP'
                  : game.phase === 'BUZZ_OPEN'
                ? game.tieBreak
                  ? 'FINALISTS'
                  : 'BROADCAST'
                : game.phase === 'ANSWERING' &&
                  game.activePlayerId
                  ? 'FOCUS'
                  : studio.cameraMode
            }
            quality={quality}
            title={
              game.phase === 'FINISHED' && isTraining
                ? t.trainingFinished.toUpperCase()
                : game.phase === 'FINISHED'
                ? game.winners
                    .map(winner =>
                      winner.nickname.toUpperCase(),
                    )
                    .join(' & ')
                : game.phase === 'ANSWERING' && activePlayer
                  ? activePlayer.nickname.toUpperCase()
                  : tieBreak
                    ? t.tieBreak.toUpperCase()
                    : 'QUIZ ARENA'
            }
            subtitle={
              game.phase === 'FINISHED' && isTraining
                ? `${game.leaderboard[0]?.score ?? 0} ${t.points}`
                : game.phase === 'FINISHED'
                ? game.winners.length > 1
                  ? t.winners.toUpperCase()
                  : t.winner.toUpperCase()
                : game.phase === 'ANSWERING' && activePlayer
                ? language === 'fr'
                  ? 'A LA MAIN'
                  : language === 'de'
                    ? 'IST DRAN'
                    : 'HAS THE FLOOR'
                : studio.phaseLabel
            }
            accentColor={studio.accentColor}
            onPerformanceUpdate={setMetrics}
          />
            </WebGLGuard>
          </ArenaErrorBoundary>
        )}
      </div>

      {/* Header */}

      <header className="qa-live-header relative flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#070B18]/85 backdrop-blur-md">

        <div className="min-w-0">
          <p className="text-xs font-black tracking-widest text-cyan-300">
            QUIZ ARENA
          </p>

          <p className="mt-1 bg-gradient-to-r from-white via-violet-200 to-amber-300 bg-clip-text text-sm font-bold tracking-wide text-transparent sm:text-base min-[120rem]:text-2xl min-[160rem]:text-3xl">
            {({
              SOLO_TRAINING: { fr: 'Entraînement solo', en: 'Solo training', de: 'Einzeltraining' },
              SOLO_BATTLE: { fr: 'Compétition solo', en: 'Solo competition', de: 'Solo-Wettbewerb' },
              HYBRID: { fr: 'Compétition hybride', en: 'Hybrid competition', de: 'Hybrid-Wettbewerb' },
              LOCAL: { fr: 'En local', en: 'Local multiplayer', de: 'Lokaler Mehrspieler' },
              ONLINE: { fr: 'En ligne', en: 'Online multiplayer', de: 'Online-Mehrspieler' },
            } as const)[game.mode][language]}
          </p>
        </div>

        <div className="qa-header-actions flex flex-wrap items-center">

          {canControlGame && game.phase !== 'FINISHED' && (
            <button
              type="button"
              onClick={togglePause}
              disabled={
                pausePending ||
                (!canPause && !isPaused) ||
                isResuming ||
                !connected
              }
              aria-label={isPaused ? t.resume : t.pause}
              title={isPaused ? t.resume : t.pause}
              className="flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-[#11172B] text-white disabled:opacity-40"
            >
              {isPaused
                ? <Play size={20} />
                : <Pause size={20} />}
            </button>
          )}

          <button
            type="button"
            onClick={toggleAudio}
            aria-label={
              soundEnabled ? t.mute : t.audio
            }
            aria-pressed={soundEnabled}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#11172B]"
          >
            {soundEnabled
              ? <Volume2 size={20} />
              : <VolumeX size={20} />}
          </button>

          <button
            type="button"
            onClick={() => {
              setGraphicsFailed(false);
              setImmersive(value => !value);
            }}
            aria-label={
              immersive ? t.lightweight : t.immersive
            }
            aria-pressed={immersive}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#11172B]"
          >
            <Monitor size={20} />
          </button>

          {immersive && (
            <select
              value={automatic ? 'AUTO' : quality}
              onChange={event => {
                const value = event.target.value;

                if (
                  value === 'AUTO' ||
                  value === 'LOW' ||
                  value === 'MEDIUM' ||
                  value === 'HIGH' ||
                  value === 'ULTRA' ||
                  value === 'CINEMA'
                ) {
                  selectQuality(value);
                }
              }}
              aria-label={gameTranslations('graphicsQuality')}
              title={gameTranslations('graphicsQuality')}
              className="h-11 max-w-28 shrink-0 rounded-xl border border-white/15 bg-[#11172B] px-2 text-xs font-bold text-cyan-200"
            >
              <option value="AUTO">AUTO</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="ULTRA">ULTRA</option>
              <option value="CINEMA">CINEMA</option>
            </select>
          )}

          {fullscreenSupported && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-pressed={fullscreen}
              aria-label={gameTranslations(
                fullscreen
                  ? 'exitFullscreen'
                  : 'enterFullscreen'
              )}
              title={gameTranslations(
                fullscreen
                  ? 'exitFullscreen'
                  : 'enterFullscreen'
              )}
              className="flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-white/15 bg-[#11172B]"
            >
              {fullscreen
                ? <Minimize size={20} />
                : <Maximize size={20} />}
            </button>
          )}

          <button
            type="button"
            onClick={onLeave}
            aria-label={t.leave}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#11172B]"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {fullscreenFailed && (
        <p
          role="status"
          className="relative z-10 bg-amber-950/90 p-2 text-center text-xs text-amber-200"
        >
          {gameTranslations('fullscreenUnavailable')}
        </p>
      )}

      {!connected && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 bg-amber-950/90 p-3 text-sm font-bold text-amber-200"
        >
          <WifiOff size={18} />
          {t.reconnecting}
        </div>
      )}

      {game.phase === 'ANSWERING' && activePlayer && (
        <div
          role="status"
          aria-live="polite"
          className={`qa-active-player relative z-10 rounded-2xl border bg-[#070B18]/90 text-center backdrop-blur-md ${
            isBroadcast && immersive &&
            !['LOCAL', 'SOLO_TRAINING', 'SOLO_BATTLE'].includes(game.mode)
              ? 'lg:hidden'
              : 'lg:mx-5 lg:max-w-sm'
          }`}
          style={{
            borderColor: activePlayer.color ?? '#22D3EE',
          }}
        >
          <p className="text-xs font-black uppercase tracking-widest text-green-300">
            {language === 'fr'
              ? 'JOUEUR ACTIF'
              : language === 'de'
                ? 'AKTIVER SPIELER'
                : 'ACTIVE PLAYER'}
          </p>

          <p
            className="qa-active-name break-words font-black"
            style={{
              color: activePlayer.color ?? '#22D3EE',
            }}
          >
            {activePlayer.nickname}
          </p>

          <p className="mt-1 text-sm text-slate-300">
            {language === 'fr'
              ? 'Est en train de répondre'
              : language === 'de'
                ? 'Beantwortet die Frage'
                : 'Is answering the question'}
          </p>
        </div>
      )}

      {pauseError && !isPaused && (
        <p
          role="alert"
          className="relative z-10 bg-red-950/90 p-3 text-center text-sm text-red-200"
        >
          {pauseError}
        </p>
      )}

      {isPaused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.paused}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#070B18]/80 p-4 backdrop-blur-sm"
        >
          <section className="w-full max-w-md rounded-3xl border border-violet-400/40 bg-[#10162A]/95 p-6 text-center shadow-2xl sm:p-10">

            <p className="text-xs font-black tracking-[0.25em] text-cyan-300">
              QUIZ ARENA
            </p>

            <h1 className="mt-5 text-3xl font-black text-white sm:text-4xl">
              {isResuming ? t.resuming : t.paused}
            </h1>

            {isResuming ? (
              <div className="my-8 text-7xl font-black tabular-nums text-amber-300">
                {Math.max(1, resumeSeconds)}
              </div>
            ) : (
              <>
                <p className="mt-6 text-sm text-slate-400">
                  {t.remaining}
                </p>

                <p className="my-3 text-5xl font-black tabular-nums text-amber-300">
                  {Math.ceil(
                    (game.pausedRemainingMs ?? 0) / 1000,
                  )} s
                </p>

                {canControlGame ? (
                  <button
                    type="button"
                    disabled={pausePending || !connected}
                    onClick={togglePause}
                    className="mt-6 min-h-14 w-full touch-manipulation rounded-2xl bg-violet-600 px-5 py-4 text-lg font-black text-white disabled:opacity-50"
                  >
                    {t.resume}
                  </button>
                ) : (
                  <p className="mt-6 text-sm text-slate-300">
                    {t.pauseWaiting}
                  </p>
                )}
              </>
            )}

            {pauseError && (
              <p
                role="alert"
                className="mt-4 text-sm text-red-300"
              >
                {pauseError}
              </p>
            )}

          </section>
        </div>
      )}

      {immersive && !isTraining && game.phase === 'FINISHED' && (
        <div className="qa-studio-final-space" aria-hidden="true" />
      )}

      {/* Visible studio area */}

      {immersive &&
        isBroadcast &&
        game.phase !== 'FINISHED' && (
          <div className="qa-studio-live-space" aria-hidden="true" />
        )}

      <section className={
        isBroadcast && game.phase !== 'FINISHED'
          ? 'qa-game-panel qa-broadcast-panel relative flex flex-col'
          : 'qa-game-panel qa-player-panel relative flex flex-col'
      }>

        {game.phase === 'COUNTDOWN' && (
          <div className="qa-countdown rounded-3xl border border-violet-500/30 bg-[#070B18]/90 text-center backdrop-blur-md">
            <h1 className="qa-countdown-title font-black">
              {t.countdown}
            </h1>

            <div className="flex justify-center">
              <GameTimer
                phaseStartedAt={game.phaseStartedAt}
                phaseEndsAt={game.phaseEndsAt}
                serverOffset={serverOffset}
                label={t.timer}
                size="lg"
              />
            </div>
          </div>
        )}

        {question &&
          game.phase !== 'FINISHED' && (
            <div
              className="qa-round"
              key={question.id}
            >
              {tieBreak && (
                <section
                  className="qa-tie-break rounded-2xl border border-amber-400/50 bg-[#11172B]/95 text-center"
                  role="status"
                >
                  <p className="text-xs font-black uppercase tracking-widest text-amber-300">
                    {t.tieBreak} · {tieBreak.roundNumber}
                  </p>

                  <p className="break-words font-bold text-white">
                    {tieBreakFinalists
                      .map(player => player.nickname)
                      .join(' · ')}
                  </p>

                  {currentPlayerId && (
                    <p className="text-xs font-bold text-slate-300">
                      {tieBreakEligible
                        ? t.tieBreakEligible
                        : t.tieBreakSpectator}
                    </p>
                  )}
                </section>
              )}

              <div className="qa-round-status flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#070B18]/90 p-2 backdrop-blur-md">

                <div className="min-w-0">
                  <p className="text-xs font-bold text-cyan-300">
                    {studio.phaseLabel}
                  </p>

                  <p className="qa-status-title mt-1 break-words font-black">
                    {activePlayer
                      ? activePlayer.nickname
                      : `${t.question} ${game.questionNumber ?? 1}`}
                  </p>
                </div>

                <GameTimer
                  phaseStartedAt={game.phaseStartedAt}
                  phaseEndsAt={game.phaseEndsAt}
                  serverOffset={serverOffset}
                  label={t.timer}
                  size="sm"
                />
              </div>

              {currentPlayerId &&
                !hasTurn &&
                game.phase !== 'ROUND_RESULT' && (
                  <motion.div
                    layout={!reducedMotion}
                    className="qa-ready-buzzer rounded-3xl border border-white/10 bg-[#070B18]/85 p-2 backdrop-blur-md"
                  >
                    <GameBuzzer
                      status={buzzerStatus}
                      label={buzzerLabels[buzzerStatus]}
                      description={
                        !tieBreakEligible
                          ? t.tieBreakWatch
                          : canBuzz
                            ? t.buzzHint
                            : attempted
                            ? t.attempted
                            : t.waiting
                      }
                      onBuzz={handleBuzz}
                    />
                  </motion.div>
                )}

              {hasTurn && (
                <div
                  role="status"
                  className="qa-your-turn rounded-2xl border border-green-400/40 bg-green-950/90 p-2 text-center font-black text-green-300"
                >
                  {t.yourTurn}
                </div>
              )}

              <div className="qa-question-slot">
              <GameQuestionCard
                question={question}
                questionNumber={
                  tieBreak?.roundNumber ??
                  game.questionNumber ??
                  1
                }
                totalQuestions={
                  tieBreak
                    ? tieBreak.roundNumber
                    : game.regularQuestionCount ??
                      game.totalQuestions
                }
                difficultyLabel={
                  t.difficulty[question.difficulty]
                }
                questionLabel={
                  tieBreak ? t.tieBreak : t.question
                }
              />
              </div>

              <motion.div
                layout={!reducedMotion}
                className="qa-answer-slot w-full min-w-0"
              >
              <GameAnswerGrid
                options={question.options}
                canAnswer={canAnswer}
                pending={pending}
                selectedOptionId={
                  result?.selectedOptionId ??
                  (hasTurn
                    ? selectedOptionId
                    : currentAnswer?.isCorrect
                      ? currentAnswer.selectedOptionId
                      : null)
                }
                correctOptionId={
                  result?.correctOptionId ?? null
                }
                incorrectOptionIds={
                  incorrectOptionIds
                }
                onAnswer={selectAnswer}
              />

              {hasTurn && (
                <button
                  type="button"
                  disabled={!canAnswer || !selectedOptionId}
                  onClick={() => {
                    if (selectedOptionId) {
                      void handleAnswer(selectedOptionId);
                    }
                  }}
                  className="qa-confirm mt-2 w-full touch-manipulation rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-lg font-black text-white disabled:opacity-40"
                >
                  {language === 'fr'
                    ? 'VALIDER MA RÉPONSE'
                    : language === 'de'
                      ? 'ANTWORT BESTÄTIGEN'
                      : 'CONFIRM MY ANSWER'}
                </button>
              )}
              </motion.div>

              {hasTurn && (
                <motion.div
                  layout={!reducedMotion}
                  className="qa-accepted-buzzer mx-auto w-full max-w-[180px]"
                >
                  <GameBuzzer
                    status="ACCEPTED"
                    label={t.accepted}
                    onBuzz={() => {}}
                  />
                </motion.div>
              )}


            </div>
          )}

        <AnimatePresence>
          {result && (
            !['LOCAL', 'SOLO_TRAINING', 'SOLO_BATTLE'].includes(game.mode) ||
            !isBroadcast ||
            (
              game.phase === 'ROUND_RESULT' &&
              result.isCorrect === true
            )
          ) && (
            <motion.section
              key={question?.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`qa-round-result rounded-3xl border bg-[#070B18]/95 text-center ${
                result.isCorrect
                  ? 'border-green-400/50'
                  : 'border-amber-400/50'
              }`}
            >
              <h2 className="text-2xl font-black sm:text-4xl">
                {result.isCorrect === true
                  ? t.correct
                  : result.isCorrect === false
                    ? t.incorrect
                    : t.timeout}
              </h2>

              {result.points > 0 && (
                <p className="mt-3 text-4xl font-black text-amber-300">
                  +{result.points} {t.points}
                </p>
              )}

              {result.explanation && (
                <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-lg">
                  {result.explanation}
                </p>
              )}
            </motion.section>
          )}
        </AnimatePresence>

        {game.phase === 'FINISHED' && isTraining && (
          <GameTrainingSummary
            game={game}
            language={language}
          />
        )}

        {game.phase === 'FINISHED' && !isTraining && (
          <section className="qa-final-result rounded-3xl border border-amber-400/40 bg-[#070B18]/95 text-center backdrop-blur-xl">

            <Trophy
              size={76}
              className="mx-auto text-amber-300"
            />

            <h1 className="mt-5 text-3xl font-black text-amber-300 sm:text-6xl">
              {t.finished}
            </h1>

            <p className="mt-6 text-sm font-bold uppercase tracking-widest text-slate-400">
              {game.winners.length > 1
                ? t.winners
                : t.winner}
            </p>

            {game.winners.map(winner => (
              <div
                key={winner.playerId}
                className="mt-4"
              >
                <h2 className="break-words text-3xl font-black sm:text-5xl">
                  {winner.nickname}
                </h2>

                <p className="mt-2 text-2xl font-black text-amber-300">
                  {winner.score} {t.points}
                </p>
              </div>
            ))}

          </section>
        )}

        {commandError && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-950/80 p-3 text-center text-sm text-red-200"
          >
            {commandError}
          </p>
        )}

        {game.phase === 'FINISHED' && (
          <section className="qa-final-actions mx-auto w-full max-w-xl space-y-2 rounded-3xl border border-violet-500/30 bg-[#070B18]/95 p-3 backdrop-blur-md">

            {canControlGame ? (
              <>
                <button
                  type="button"
                  disabled={!connected || replaying}
                  onClick={handleReplay}
                  className="flex min-h-16 w-full touch-manipulation items-center justify-center gap-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 p-4 text-white shadow-lg transition-colors hover:brightness-110 disabled:opacity-50"
                >
                  {replaying ? (
                    <LoaderCircle
                      size={26}
                      className="animate-spin"
                    />
                  ) : (
                    null
                  )}

                  <span>
                    <span className="block text-xl font-black min-[160rem]:!text-[56px]">
                      {replaying
                        ? t.replayStarting
                        : t.replay}
                    </span>
                    {!replaying && (
                      <span className="block text-xs text-violet-200 min-[160rem]:!text-[30px]">
                        {t.replayDescription}
                      </span>
                    )}
                  </span>
                </button>

                {(isHost || (
                  (
                    game.mode === 'LOCAL' ||
                    game.mode === 'SOLO_TRAINING' ||
                    game.mode === 'SOLO_BATTLE'
                  ) &&
                  session.role === 'PLAYER'
                )) && (
                <button
                  type="button"
                  disabled={replaying}
                  onClick={onNewConfiguration}
                  className="flex min-h-14 w-full touch-manipulation items-center justify-center gap-3 rounded-2xl border border-cyan-400/40 bg-cyan-400/10 p-4 font-bold text-cyan-200 disabled:opacity-50"
                >
                  <Settings size={22} />
                  {t.newConfiguration}
                </button>
                )}
              </>
            ) : (
              <p
                role="status"
                className="rounded-xl bg-violet-500/10 p-4 text-center text-violet-200"
              >
                {t.replayWaiting}
              </p>
            )}

            <button
              type="button"
              disabled={replaying}
              onClick={onLeave}
              className="flex min-h-12 w-full touch-manipulation items-center justify-center gap-3 rounded-2xl border border-white/10 p-3 font-bold text-slate-300 hover:text-red-300 disabled:opacity-50"
            >
              <LogOut size={20} />
              {t.quitGame}
            </button>

            {replayError && (
              <p
                role="alert"
                className="rounded-xl bg-red-950/80 p-3 text-center text-red-200"
              >
                {replayError}
              </p>
            )}
          </section>
        )}

        {/* Live leaderboard */}

        {(!isTraining || game.phase !== 'FINISHED') && (
        <section className={`qa-leaderboard rounded-3xl border border-violet-500/20 bg-[#070B18]/90 p-3 backdrop-blur-md ${
          isBroadcast && immersive && game.phase !== 'FINISHED'
            ? 'lg:hidden'
            : ''
        }`}>

          <h2 className="text-lg font-black text-violet-200">
            {t.leaderboard}
          </h2>

          {(isTraining || game.mode === 'SOLO_BATTLE' || game.mode === 'HYBRID') && game.phase === 'ROUND_RESULT' && (
            <div className="mt-2 flex flex-col gap-2 sm:hidden">
              {game.leaderboard.map(player => (
                <div
                  key={player.playerId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-violet-400/20 bg-violet-500/10 px-3 py-2"
                >
                  <span className="min-w-0 truncate font-bold text-violet-200">
                    {player.nickname}
                  </span>
                  <span className="shrink-0 font-black text-amber-300">
                    {player.score} {t.points}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className={`grid grid-cols-2 gap-3 sm:grid-cols-4 ${
            (isTraining || game.mode === 'SOLO_BATTLE' || game.mode === 'HYBRID') && game.phase === 'ROUND_RESULT'
              ? 'hidden sm:grid'
              : ''
          }`}>
            {game.leaderboard.map(player => (
              <GamePlayerPodium
                key={player.playerId}
                player={player}
                isActive={
                  player.playerId ===
                  game.activePlayerId
                }
                isAttempted={
                  game.attemptedPlayerIds.includes(
                    player.playerId,
                  )
                }
                isCurrentPlayer={
                  player.playerId === currentPlayerId
                }
                botLabel={t.bot}
                pointsLabel={t.points}
              />
            ))}
          </div>
        </section>
        )}

      </section>
    </main>
  );
}
