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
  LogOut,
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

  const canStart =
    isHost &&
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

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen?.();
      }
    } catch {
      // Fullscreen may not be available on every device.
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

        <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-10 sm:py-6">
          <ArenaLogo />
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
          clearSession(code);
          setSession(null);
          setPlayerSession(null);
          router.push('/create');
        }}
        onLeave={leaveRoom}
      />
    );
  }

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <ArenaBackground />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-10 sm:py-6">
        <ArenaLogo />
        <LanguageSwitcher />
      </header>

      <section className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-12 pt-4 sm:px-8">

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

            <div className="mb-8 text-center">

              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold">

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

              <h1 className="bg-gradient-to-r from-white via-violet-200 to-amber-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-5xl">
                {t('title')}
              </h1>

              <p className="mt-3 text-slate-400">
                {t('subtitle')}
              </p>

            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-center text-sm text-red-300"
              >
                {error === 'UNAUTHORIZED'
                  ? t('invalidSession')
                  : t('connectionError')}
              </div>
            )}

            <div className={`grid gap-5 ${
              isHost ? 'lg:grid-cols-[320px_1fr]' : ''
            }`}>

              {isHost && (
                <aside className="space-y-4">

                  <div className="rounded-3xl border border-violet-400/20 bg-slate-900/75 p-6 text-center backdrop-blur-xl">

                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                      {t('code')}
                    </p>

                    <div className="my-5 font-mono text-4xl font-black tracking-[0.12em] text-amber-400">
                      {code}
                    </div>

                    <button
                      type="button"
                      onClick={() => copyValue(code)}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-violet-300 hover:bg-white/10"
                    >
                      {copied ? <Check size={17} /> : <Copy size={17} />}
                      {copied ? t('copied') : t('copyCode')}
                    </button>

                    {origin && (
                      <div className="mx-auto mt-6 w-fit rounded-2xl bg-white p-4">
                        <QRCodeSVG
                          value={inviteUrl}
                          size={176}
                          level="M"
                          marginSize={4}
                        />
                      </div>
                    )}

                    <p className="mt-4 text-sm text-slate-400">
                      {t('scanQr')}
                    </p>

                    <button
                      type="button"
                      onClick={() => copyValue(inviteUrl)}
                      className="mt-5 w-full rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-4 py-3 text-sm font-semibold text-cyan-300 hover:bg-cyan-400/10"
                    >
                      {t('copyLink')}
                    </button>

                  </div>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="hidden w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300 sm:flex"
                  >
                    <Maximize size={17} />
                    {t('fullscreen')}
                  </button>

                </aside>
              )}

              <div className="space-y-5">

                <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur-xl sm:p-7">

                  <div className="mb-6 flex items-center justify-between">

                    <div className="flex items-center gap-3">
                      <Users size={23} className="text-violet-400" />
                      <h2 className="text-xl font-bold">
                        {t('players')}
                      </h2>
                    </div>

                    <span className="font-mono text-xl font-bold text-cyan-300">
                      {connectedPlayers}/{lobby?.maxPlayers ?? '—'}
                    </span>

                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">

                    <AnimatePresence>

                      {lobby?.players.map(player => (
                        <motion.div
                          key={player.id}
                          initial={false}
                          animate={{ opacity: player.isConnected ? 1 : 0.5 }}
                          layout
                          className="min-w-0 rounded-2xl border bg-white/5 p-4 text-center"
                          style={{
                            borderColor: player.color ?? '#475569',
                          }}
                        >

                          <div
                            className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full text-xl font-black text-slate-950"
                            style={{
                              backgroundColor: player.color ?? '#94A3B8',
                            }}
                          >
                            {player.nickname.charAt(0).toUpperCase()}
                          </div>

                          <div className="truncate font-bold text-white">
                            {player.nickname}
                          </div>

                          {(playerSession ?? session).playerId === player.id && (
                            <div className="mt-1 text-xs text-violet-300">
                              {t('you')}
                            </div>
                          )}

                          <div className={`mt-3 text-xs ${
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
                        className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-3"
                      >
                        <UserPlus
                          size={27}
                          className="text-slate-600"
                        />

                        <span className="text-center text-xs text-slate-500">
                          {t('emptySlot')}
                        </span>
                      </div>
                    ))}

                  </div>
                </div>

                {lobby && (
                  <div className="grid grid-cols-3 gap-3">

                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center">
                      <Globe2 size={22} className="mx-auto mb-2 text-cyan-400" />
                      <span className="text-xs font-semibold sm:text-sm">
                        {languageNames[lobby.language]}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center">
                      <Layers size={22} className="mx-auto mb-2 text-violet-400" />
                      <span className="text-xs font-semibold sm:text-sm">
                        {t('questions', { count: lobby.questionCount })}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-center">
                      <Flame size={22} className="mx-auto mb-2 text-amber-400" />
                      <span className="text-xs font-semibold sm:text-sm">
                        {difficultyLabel}
                      </span>
                    </div>

                  </div>
                )}

                {isHost ? (
                  <div className="space-y-3">

                    <button
                      type="button"
                      disabled={!canStart}
                      onClick={handleStartGame}
                      className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-5 text-lg font-bold text-white transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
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
                      <p className="text-center text-xs text-slate-400">
                        {t('minimumPlayers')}
                      </p>
                    )}

                    {startError && (
                      <p
                        role="alert"
                        className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-center text-sm text-red-300"
                      >
                        {startError}
                      </p>
                    )}

                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/10 p-5 text-center text-violet-200">

                    <LoaderCircle size={21} className="shrink-0 animate-spin" />

                    <span className="text-sm font-semibold">
                      {t('waiting')}
                    </span>

                  </div>
                )}

              </div>
            </div>

            <button
              type="button"
              onClick={leaveRoom}
              className="mx-auto mt-8 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm text-slate-400 transition-colors hover:text-red-400"
            >
              <LogOut size={17} />
              {t('leave')}
            </button>

          </>
        )}

      </section>
    </main>
  );
}
