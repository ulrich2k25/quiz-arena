'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'motion/react';

import {
  Users,
  UserPlus,
  Copy,
  Check,
  Play,
  Wifi,
  WifiOff,
  LoaderCircle,
  Power,
  Minimize,
  Maximize,
  Globe2,
  Layers,
  Flame,
} from 'lucide-react';

import { Link, useRouter } from '@/i18n/navigation';
import { ArenaLogo } from '@/components/ui/arena-logo';
import { ArenaBackground } from '@/components/home/arena-background';
import { LanguageSwitcher } from '@/components/layout/language-switcher';

import {
  getSession,
  getRoomSessions,
  clearSession,
} from '@/lib/session';
import { useLobby } from '@/hooks/use-lobby';
import { CreateRoomScreen } from '@/components/create/create-room-screen';
import { useFullscreen } from '@/hooks/use-fullscreen';

import type {
  GameSession,
  Language,
} from '@/lib/types';

import {
  LiveGameScreen,
} from '@/components/game/live-game-screen';

interface LobbyScreenProps {
  code: string;
}

const languageNames = {
  fr: 'Français',
  en: 'English',
  de: 'Deutsch',
};

export function LobbyScreen({ code }: LobbyScreenProps) {
  const t = useTranslations('Lobby');
  const difficultyT = useTranslations('Difficulty');
  const createT = useTranslations('CreateRoom');

  const locale = useLocale();
  const router = useRouter();

  const [session, setSession] = useState<GameSession | null>(null);
  const [playerSession, setPlayerSession] =
    useState<GameSession | null>(null);

  const playerConnection = useLobby(playerSession);

  const [initialized, setInitialized] = useState(false);
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState(false);
  const {
    supported: fullscreenAvailable,
    fullscreen: isFullscreen,
    toggleFullscreen,
  } = useFullscreen();
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [configurationMatchId, setConfigurationMatchId] =
    useState<string | null>(null);

  const leaveLabels = {
    fr: {
      title: 'Quitter le salon ?',
      description: 'Tu vas quitter cette partie.',
      cancel: 'Annuler',
      confirm: 'Quitter',
    },
    en: {
      title: 'Leave the lobby?',
      description: 'You are about to leave this game.',
      cancel: 'Cancel',
      confirm: 'Leave',
    },
    de: {
      title: 'Lobby verlassen?',
      description: 'Du verlässt dieses Spiel.',
      cancel: 'Abbrechen',
      confirm: 'Verlassen',
    },
  }[locale as Language];




  const {
    lobby,
    game,
    status,
    connected,
    error,
    lastBuzz,
    lastAnswer,
    serverOffset,
    startGame,
    replayGame,
    reconfigureGame,
    pauseGame,
    resumeGame,
    buzz,
    answer,
  } = useLobby(session);

  const [starting, setStarting] = useState(false);
  const [startError, setStartError] =
    useState<string | null>(null);

  useEffect(() => {
    const sessions = getRoomSessions(code);

    setSession(
      sessions.host ??
      sessions.player ??
      getSession(code),
    );

    setPlayerSession(
      sessions.host ? sessions.player : null,
    );
    setOrigin(window.location.origin);
    setInitialized(true);
  }, [code]);

  const isHost = session?.role === 'HOST';

  const canReconfigure =
    isHost ||
    (
      session?.role === 'PLAYER' &&
      (
        lobby?.mode === 'LOCAL' ||
        lobby?.mode === 'SOLO_TRAINING' ||
        lobby?.mode === 'SOLO_BATTLE'
      )
    );

  useEffect(() => {
    if (
      game?.phase !== 'FINISHED' ||
      configurationMatchId !== (game.matchId ?? game.roomCode)
    ) {
      setConfigurationMatchId(null);
    }
  }, [game?.phase, game?.matchId, game?.roomCode, configurationMatchId]);

  const humanPlayers =
    lobby?.players.filter(
      player =>
        player.type === 'HUMAN' &&
        player.isConnected,
    ).length ?? 0;

  const botPlayers =
    lobby?.players.filter(
      player => player.type === 'BOT',
    ).length ?? 0;

  const enoughPlayers = (() => {
    switch (lobby?.mode) {
      case 'SOLO_TRAINING':
        return humanPlayers === 1 &&
          botPlayers === 0;

      case 'SOLO_BATTLE':
        return humanPlayers === 1 &&
          botPlayers >= 1;

      case 'HYBRID':
        return humanPlayers >= 1 &&
          botPlayers >= 1;

      case 'LOCAL':
      case 'ONLINE':
        return humanPlayers >= 2;

      default:
        return false;
    }
  })();

  const canStartParticipant =
    session?.role === 'HOST' ||
    (
      session?.role === 'PLAYER' &&
      (
        lobby?.mode === 'LOCAL' ||
        lobby?.mode === 'SOLO_TRAINING' ||
        lobby?.mode === 'SOLO_BATTLE'
      )
    );

  const canStart =
    canStartParticipant &&
    connected &&
    enoughPlayers &&
    (!playerSession || playerConnection.connected) &&
    lobby?.status === 'WAITING' &&
    !starting;

  async function handleStartGame() {
    if (!canStart) return;

    setStarting(true);
    setStartError(null);

    try {
      const response = await startGame();

      if (!response.success) {
        setStartError(response.error);
      }
    } catch (error) {
      setStartError(
        error instanceof Error
          ? error.message
          : 'START_FAILED',
      );
    } finally {
      setStarting(false);
    }
  }

  const connectedPlayers =
    lobby?.players.filter(player => player.isConnected).length ?? 0;

  const inviteUrl =
    `${origin}/${locale}/join?code=${encodeURIComponent(code)}`;

  async function copyValue(value: string) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const input = document.createElement('textarea');
        input.value = value;
        input.style.position = 'fixed';
        input.style.opacity = '0';

        document.body.appendChild(input);
        input.select();

        const success = document.execCommand('copy');
        input.remove();

        if (!success) throw new Error('COPY_FAILED');
      }

      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(t('copyLink'), value);
    }
  }


  function leaveRoom() {
    clearSession(code);
    setSession(null);
    setPlayerSession(null);
    router.push('/');
  }

  const difficultyLabel =
    lobby?.difficulty === 'EASY'
      ? difficultyT('easy')
      : lobby?.difficulty === 'MEDIUM'
        ? difficultyT('medium')
        : lobby?.difficulty === 'HARD'
          ? difficultyT('hard')
          : createT('mixed');

  if (
    initialized &&
    session &&
    lobby?.status === 'CANCELLED'
  ) {
    return (
      <main className="relative min-h-dvh overflow-hidden">
        <ArenaBackground />

        <header className="relative z-10 mx-auto flex w-full max-w-7xl min-[120rem]:max-w-[94vw] items-center justify-between gap-3 px-4 py-4 sm:px-10 sm:py-6 lg:max-2xl:py-3">
          <div className="min-w-0 min-[120rem]:origin-left min-[120rem]:scale-125 min-[160rem]:scale-150"><ArenaLogo /></div>
          <LanguageSwitcher />
        </header>

        <section className="relative z-10 mx-auto flex min-h-[65vh] max-w-xl items-center px-4">
          <div
            role="alert"
            className="w-full rounded-3xl border border-amber-400/20 bg-slate-900/90 p-8 text-center backdrop-blur-xl"
          >
            <WifiOff
              size={42}
              className="mx-auto mb-5 text-amber-400"
            />

            <h1 className="mb-4 text-2xl font-bold text-white">
              {t('interruptedTitle')}
            </h1>

            <p className="mb-8 leading-relaxed text-slate-300">
              {t('interruptedDescription')}
            </p>

            <button
              type="button"
              onClick={() => {
                clearSession(code);
                setSession(null);
                setPlayerSession(null);
                router.push('/create');
              }}
              className="mb-3 w-full rounded-xl bg-violet-600 px-5 py-4 font-bold text-white"
            >
              {t('createNewRoom')}
            </button>

            <button
              type="button"
              onClick={leaveRoom}
              className="w-full rounded-xl border border-white/10 px-5 py-4 text-slate-300"
            >
              {t('leave')}
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (
    initialized &&
    canReconfigure &&
    session &&
    lobby &&
    game?.phase === 'FINISHED' &&
    game.roomCode === code.trim().toUpperCase() &&
    configurationMatchId === (game.matchId ?? game.roomCode)
  ) {
    return (
      <CreateRoomScreen
        key={configurationMatchId}
        reconfiguration={{
          initial: {
            mode: lobby.mode,
            language: lobby.language,
            maxPlayers: lobby.maxPlayers,
            botCount: lobby.botCount,
            botProfileIds: lobby.botProfileIds,
            categoryIds: lobby.categories?.map(
              category => category.categoryId,
            ) ?? [],
            questionCount: lobby.questionCount,
            difficulty: lobby.difficulty ?? 'MIXED',
            buzzTimeSeconds: lobby.buzzTimeSeconds,
            answerTimeSeconds: lobby.answerTimeSeconds,
          },
          humanCount: lobby.players.filter(
            player => player.type === 'HUMAN',
          ).length,
          onCancel: () => setConfigurationMatchId(null),
          onSubmit: async configuration => {
            const response = await reconfigureGame(configuration);

            if (!response.success) {
              throw new Error(response.error);
            }

            setConfigurationMatchId(null);
          },
        }}
      />
    );
  }

  if (
    initialized &&
    session &&
    game &&
    game.roomCode === code.trim().toUpperCase() &&
    game.phase !== 'LOBBY'
  ) {
    return (
      <LiveGameScreen
        key={game.matchId ?? game.roomCode}
        game={game}
        lobby={lobby}
        session={playerSession ?? session}
        hostControls={isHost}
        language={
          (lobby?.language ?? locale) as Language
        }
        connected={
          connected &&
          (!playerSession || playerConnection.connected)
        }
        serverOffset={serverOffset}
        lastBuzz={lastBuzz}
        lastAnswer={lastAnswer}
        onBuzz={
          playerSession ? playerConnection.buzz : buzz
        }
        onAnswer={
          playerSession ? playerConnection.answer : answer
        }
        onPause={pauseGame}
        onResume={resumeGame}
        onReplay={replayGame}
        onNewConfiguration={() => {
          if (canReconfigure && lobby && game.phase === 'FINISHED') {
            setConfigurationMatchId(game.matchId ?? game.roomCode);
          }
        }}
        onLeave={leaveRoom}
      />
    );
  }

  return (
    <main data-mode={lobby?.mode} className="qa-lobby relative min-h-dvh overflow-hidden">
      <ArenaBackground />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl min-[120rem]:max-w-[94vw] items-center justify-between gap-3 px-4 py-4 sm:px-10 sm:py-6 lg:max-2xl:py-3">
        <div className="min-w-0 min-[120rem]:origin-left min-[120rem]:scale-125 min-[160rem]:scale-150"><ArenaLogo /></div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <LanguageSwitcher />

          {fullscreenAvailable && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={t('fullscreen')}
              aria-pressed={isFullscreen}
              title={t('fullscreen')}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-all hover:border-violet-400/50 hover:bg-violet-500/15 focus-visible:outline-2 focus-visible:outline-violet-400 2xl:h-12 2xl:w-12 min-[120rem]:h-[60px] min-[120rem]:w-[60px] min-[160rem]:h-20 min-[160rem]:w-20"
            >
              {isFullscreen ? (
                <Minimize className="h-5 w-5 min-[120rem]:h-8 min-[120rem]:w-8 min-[160rem]:h-10 min-[160rem]:w-10" />
              ) : (
                <Maximize className="h-5 w-5 min-[120rem]:h-8 min-[120rem]:w-8 min-[160rem]:h-10 min-[160rem]:w-10" />
              )}
            </button>
          )}

          {session && (
            <button
              type="button"
              onClick={() => setConfirmLeave(true)}
              aria-label={t('leave')}
              title={t('leave')}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-all hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-red-400 2xl:h-12 2xl:w-12 min-[120rem]:h-[60px] min-[120rem]:w-[60px] min-[160rem]:h-20 min-[160rem]:w-20"
            >
              <Power className="h-5 w-5 min-[120rem]:h-8 min-[120rem]:w-8 min-[160rem]:h-10 min-[160rem]:w-10" />
            </button>
          )}
        </div>
      </header>

      <section className="relative z-10 mx-auto w-full max-w-6xl xl:max-w-7xl min-[120rem]:max-w-[94vw] px-4 pb-12 pt-4 sm:px-8 lg:max-2xl:pb-4 lg:max-2xl:pt-1">

        {!initialized ? (
          <div className="flex min-h-[50vh] items-center justify-center">
            <LoaderCircle
              size={40}
              className="animate-spin text-violet-400"
            />
          </div>
        ) : !session ? (
          <div className="mx-auto max-w-md rounded-3xl border border-white/10 bg-slate-900/80 p-8 text-center">

            <p className="mb-6 text-slate-300">
              {t('noSession')}
            </p>

            <Link
              href={`/join?code=${encodeURIComponent(code)}`}
              className="block rounded-xl bg-violet-600 px-5 py-4 font-bold text-white"
            >
              {t('joinRoom')}
            </Link>

          </div>
        ) : (
          <>

            <div className="qa-lobby-intro mb-8 text-center md:max-lg:mb-5 md:max-lg:portrait:mb-8 lg:max-2xl:mb-5">

              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs min-[120rem]:text-lg min-[160rem]:text-2xl font-bold">

                {connected ? (
                  <>
                    <Wifi size={15} className="text-emerald-400" />
                    <span className="text-emerald-400">
                      {t('connected')}
                    </span>
                  </>
                ) : (
                  <>
                    <WifiOff size={15} className="text-amber-400" />
                    <span className="text-amber-400">
                      {status === 'error'
                        ? t('connectionError')
                        : status === 'reconnecting'
                          ? t('reconnecting')
                          : t('connecting')}
                    </span>
                  </>
                )}

              </div>

              <h1 className="bg-gradient-to-r from-white via-violet-200 to-amber-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-5xl min-[120rem]:text-7xl min-[160rem]:text-8xl">
                {t('title')}
              </h1>

              <p className="mt-3 font-medium bg-gradient-to-r from-slate-200 via-violet-200 to-amber-200 bg-clip-text text-transparent min-[120rem]:text-2xl min-[160rem]:text-4xl">
                {t('subtitle')}
              </p>

            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-center text-sm min-[120rem]:text-xl min-[160rem]:text-2xl text-red-300"
              >
                {error === 'UNAUTHORIZED'
                  ? t('invalidSession')
                  : t('connectionError')}
              </div>
            )}

            <div className={`qa-lobby-layout grid gap-5 ${
              isHost ? 'md:landscape:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)] min-[120rem]:grid-cols-[28%_minmax(0,1fr)]' : ''
            }`}>

              {isHost && (
                <aside className="qa-lobby-invite space-y-4">

                  <div className="rounded-3xl border border-violet-400/20 bg-slate-900/75 p-6 text-center backdrop-blur-xl md:max-lg:portrait:grid md:max-lg:portrait:grid-cols-2 md:max-lg:portrait:items-center md:max-lg:portrait:gap-x-6 md:max-lg:portrait:gap-y-3">

                    <p className="text-xs min-[120rem]:text-lg min-[160rem]:text-2xl font-bold uppercase tracking-widest text-slate-400">
                      {t('code')}
                    </p>

                    <div className="my-5 lg:max-2xl:my-3 md:max-lg:portrait:my-2 md:max-lg:portrait:text-5xl font-mono text-4xl min-[120rem]:text-6xl min-[160rem]:text-8xl font-black tracking-[0.12em] text-amber-400">
                      {code}
                    </div>

                    <button
                      type="button"
                      onClick={() => copyValue(code)}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm min-[120rem]:text-xl min-[160rem]:text-2xl font-semibold text-violet-300 hover:bg-white/10"
                    >
                      {copied ? <Check size={17} /> : <Copy size={17} />}
                      {copied ? t('copied') : t('copyCode')}
                    </button>

                    {origin && (
                      <div className="mx-auto mt-6 lg:max-2xl:mt-4 md:max-lg:portrait:col-start-2 md:max-lg:portrait:row-start-1 md:max-lg:portrait:row-span-4 md:max-lg:portrait:mt-0 w-fit rounded-2xl bg-white p-4">
                        <QRCodeSVG
                          value={inviteUrl}
                          size={176}
                          className="h-auto w-44 min-[120rem]:w-72 min-[160rem]:w-[420px]"
                          level="M"
                          marginSize={4}
                        />
                      </div>
                    )}

                    <p className="mt-4 text-sm min-[120rem]:text-xl min-[160rem]:text-2xl text-slate-400">
                      {t('scanQr')}
                    </p>

                    <button
                      type="button"
                      onClick={() => copyValue(inviteUrl)}
                      className="mt-5 lg:max-2xl:mt-3 md:max-lg:portrait:col-span-2 md:max-lg:portrait:mt-0 w-full rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-4 py-3 text-sm min-[120rem]:text-xl min-[160rem]:text-2xl font-semibold text-cyan-300 hover:bg-cyan-400/10"
                    >
                      {t('copyLink')}
                    </button>

                  </div>


                </aside>
              )}

              <div className="qa-lobby-content space-y-5 lg:max-2xl:space-y-3">

                <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur-xl sm:p-7">

                  <div className="mb-6 flex items-center justify-between">

                    <div className="flex items-center gap-3">
                      <Users size={23} className="text-violet-400" />
                      <h2 className="text-xl min-[120rem]:text-3xl min-[160rem]:text-4xl font-bold">
                        {t('players')}
                      </h2>
                    </div>

                    <span className="font-mono text-xl min-[120rem]:text-3xl min-[160rem]:text-4xl font-bold text-cyan-300">
                      {connectedPlayers}/{lobby?.maxPlayers ?? '—'}
                    </span>

                  </div>

                  <div className="qa-lobby-players grid grid-cols-2 gap-3 sm:grid-cols-3 md:max-lg:landscape:grid-cols-2 md:max-lg:portrait:grid-cols-4 xl:grid-cols-4">

                    <AnimatePresence>

                      {lobby?.players.map(player => (
                        <motion.div
                          key={player.id}
                          initial={false}
                          animate={{ opacity: player.isConnected ? 1 : 0.5 }}
                          layout
                          className="qa-lobby-player min-w-0 rounded-2xl border bg-white/5 p-4 text-center"
                          style={{
                            borderColor: player.color ?? '#475569',
                          }}
                        >

                          <div
                            className="mx-auto mb-3 flex h-14 w-14 min-[120rem]:h-24 min-[120rem]:w-24 min-[160rem]:h-32 min-[160rem]:w-32 items-center justify-center rounded-full text-xl font-black text-slate-950"
                            style={{
                              backgroundColor: player.color ?? '#94A3B8',
                            }}
                          >
                            {player.nickname.charAt(0).toUpperCase()}
                          </div>

                          <div className="truncate font-bold text-white min-[120rem]:text-2xl min-[160rem]:text-4xl">
                            {player.nickname}
                          </div>

                          {(playerSession ?? session).playerId === player.id && (
                            <div className="mt-1 text-xs min-[120rem]:text-lg min-[160rem]:text-2xl text-violet-300">
                              {t('you')}
                            </div>
                          )}

                          <div className={`mt-3 text-xs min-[120rem]:text-lg min-[160rem]:text-2xl ${
                            player.isConnected
                              ? 'text-emerald-400'
                              : 'text-slate-500'
                          }`}>
                            ● {player.isConnected
                              ? t('connected')
                              : t('disconnected')}
                          </div>

                        </motion.div>
                      ))}

                    </AnimatePresence>

                    {Array.from({
                      length: Math.max(
                        0,
                        (lobby?.maxPlayers ?? 0) -
                        (lobby?.players.length ?? 0),
                      ),
                    }).map((_, index) => (
                      <div
                        key={`empty-${index}`}
                        className="qa-lobby-empty flex min-h-36 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-3"
                      >
                        <UserPlus
                          size={27}
                          className="text-slate-600"
                        />

                        <span className="text-center text-xs min-[120rem]:text-lg min-[160rem]:text-2xl text-slate-500">
                          {t('emptySlot')}
                        </span>
                      </div>
                    ))}

                  </div>
                </div>

                {lobby && (
                  <div className="qa-lobby-settings grid grid-cols-3 gap-3">

                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center">
                      <Globe2 size={22} className="mx-auto mb-2 min-[120rem]:h-10 min-[120rem]:w-10 min-[160rem]:h-14 min-[160rem]:w-14 text-cyan-400" />
                      <span className="text-xs min-[120rem]:text-lg min-[160rem]:text-2xl font-bold sm:text-sm min-[120rem]:text-2xl min-[160rem]:text-3xl bg-gradient-to-r from-white via-violet-200 to-amber-200 bg-clip-text text-transparent">
                        {languageNames[lobby.language]}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center">
                      <Layers size={22} className="mx-auto mb-2 min-[120rem]:h-10 min-[120rem]:w-10 min-[160rem]:h-14 min-[160rem]:w-14 text-violet-400" />
                      <span className="text-xs min-[120rem]:text-lg min-[160rem]:text-2xl font-bold sm:text-sm min-[120rem]:text-2xl min-[160rem]:text-3xl bg-gradient-to-r from-white via-violet-200 to-amber-200 bg-clip-text text-transparent">
                        {t('questions', { count: lobby.questionCount })}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center">
                      <Flame size={22} className="mx-auto mb-2 min-[120rem]:h-10 min-[120rem]:w-10 min-[160rem]:h-14 min-[160rem]:w-14 text-amber-400" />
                      <span className="text-xs min-[120rem]:text-lg min-[160rem]:text-2xl font-bold sm:text-sm min-[120rem]:text-2xl min-[160rem]:text-3xl bg-gradient-to-r from-white via-violet-200 to-amber-200 bg-clip-text text-transparent">
                        {difficultyLabel}
                      </span>
                    </div>

                  </div>
                )}

                {canStartParticipant ? (
                  <div className="space-y-3">

                    <button
                      type="button"
                      disabled={!canStart}
                      onClick={handleStartGame}
                      className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-5 text-lg min-[120rem]:text-3xl min-[160rem]:text-4xl font-bold text-white transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {starting ? (
                        <LoaderCircle
                          size={23}
                          className="animate-spin"
                        />
                      ) : (
                        <Play size={23} />
                      )}
                      {t('start')}
                    </button>

                    {!enoughPlayers && (
                      <p className="text-center text-xs min-[120rem]:text-lg min-[160rem]:text-2xl text-slate-400">
                        {t(
                          lobby?.mode === 'SOLO_TRAINING' ||
                          lobby?.mode === 'SOLO_BATTLE'
                            ? 'minimumSoloPlayer'
                            : 'minimumPlayers'
                        )}
                      </p>
                    )}

                    {startError && (
                      <p
                        role="alert"
                        className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-center text-sm min-[120rem]:text-xl min-[160rem]:text-2xl text-red-300"
                      >
                        {startError}
                      </p>
                    )}

                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/10 p-5 text-center text-violet-200">

                    <LoaderCircle size={21} className="shrink-0 animate-spin" />

                    <span className="text-sm min-[120rem]:text-xl min-[160rem]:text-2xl font-semibold">
                      {t('waiting')}
                    </span>

                  </div>
                )}

              </div>
            </div>


          </>
        )}

      </section>
    {confirmLeave && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#070B18]/80 p-4 backdrop-blur-md"
          onKeyDown={event => {
            if (event.key === 'Escape') setConfirmLeave(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-room-title"
            className="w-full max-w-md rounded-3xl border border-white/15 bg-[#10162A] p-6 text-center shadow-2xl min-[120rem]:max-w-2xl min-[120rem]:p-10 min-[160rem]:max-w-4xl"
          >
            <Power className="mx-auto mb-4 h-9 w-9 text-slate-300 min-[120rem]:h-14 min-[120rem]:w-14" />

            <h2 id="leave-room-title" className="text-2xl font-black text-white min-[120rem]:text-4xl min-[160rem]:text-5xl">
              {leaveLabels.title}
            </h2>

            <p className="mt-3 text-sm min-[120rem]:text-xl min-[160rem]:text-2xl text-slate-400 min-[120rem]:text-2xl">
              {leaveLabels.description}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmLeave(false)}
                className="min-h-12 rounded-xl border border-white/15 px-3 py-3 font-bold text-white min-[120rem]:py-5 min-[120rem]:text-2xl"
              >
                {leaveLabels.cancel}
              </button>

              <button
                type="button"
                onClick={() => {
                  setConfirmLeave(false);
                  leaveRoom();
                }}
                className="min-h-12 rounded-xl border border-red-400/30 bg-red-500/15 px-3 py-3 font-bold text-red-300 min-[120rem]:py-5 min-[120rem]:text-2xl"
              >
                {leaveLabels.confirm}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
