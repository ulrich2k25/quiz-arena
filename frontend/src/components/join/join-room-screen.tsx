'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import {
  ArrowLeft,
  Gamepad2,
  Zap,
  LoaderCircle,
  Wifi,
  Hash,
  UserRound,
} from 'lucide-react';

import { Link, useRouter } from '@/i18n/navigation';
import { ArenaLogo } from '@/components/ui/arena-logo';
import {
  AvatarSelector,
  type HumanAvatar,
} from '@/components/ui/avatar-selector';
import { ArenaBackground } from '@/components/home/arena-background';
import { LanguageSwitcher } from '@/components/layout/language-switcher';

import { api, ApiError } from '@/lib/api';
import { saveSession, getSession } from '@/lib/session';

export function JoinRoomScreen() {
  const t = useTranslations('JoinRoom');
  const common = useTranslations('Common');

  const router = useRouter();
  const searchParams = useSearchParams();

  const [code, setCode] = useState(
    (searchParams.get('code') ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6),
  );

  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState<HumanAvatar>('male');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitting = useRef(false);

  const validCode = /^[A-Z0-9]{6}$/.test(code);

  const validNickname =
    nickname.trim().length >= 2 &&
    nickname.trim().length <= 20;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting.current) return;

    setError(null);

    if (!validCode) {
      setError(t('invalidCode'));
      return;
    }

    if (!validNickname) {
      setError(t('invalidNickname'));
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      const existingSession = getSession(code);

      if (existingSession?.role === 'PLAYER') {
        router.push(`/lobby/${code}`);
        return;
      }

      const result = await api.joinRoom({
        code,
        nickname: nickname.trim(),
          avatar,
      });

      saveSession({
        roomCode: result.roomCode,
        role: 'PLAYER',
        token: result.sessionToken,
        playerId: result.player.id,
      });

      router.push(`/lobby/${result.roomCode}`);

    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError(t('notFound'));
      } else if (err instanceof ApiError && err.status === 409) {
        setError(t('conflict'));
      } else {
        setError(t('error'));
      }

      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <main className="qa-join relative flex min-h-dvh flex-col overflow-hidden">
      <ArenaBackground />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl min-[120rem]:max-w-[94vw] items-center justify-between gap-3 px-4 py-4 sm:px-10 sm:py-6">
        <div className="min-[120rem]:origin-left min-[120rem]:scale-125 min-[160rem]:scale-150"><ArenaLogo /></div>
        <LanguageSwitcher />
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-lg lg:max-w-7xl min-[120rem]:max-w-[90vw] flex-1 flex-col justify-center px-4 py-6 sm:px-6">

        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm min-[120rem]:text-xl min-[160rem]:text-2xl text-slate-400 transition-colors hover:text-white"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          {common('back')}
        </Link>

        <div className="grid items-center gap-8 lg:grid-cols-2 min-[120rem]:gap-16">
        <div className="mb-7 text-center lg:mb-0">

          <div className="mx-auto mb-5 flex h-20 w-20 min-[120rem]:h-32 min-[120rem]:w-32 min-[160rem]:h-48 min-[160rem]:w-48 items-center justify-center rounded-[28px] border border-violet-400/30 bg-violet-500/15 shadow-[0_0_60px_rgba(124,58,237,0.35)]">
            <Gamepad2
              size={42}
              className="text-violet-300 min-[120rem]:h-20 min-[120rem]:w-20 min-[160rem]:h-28 min-[160rem]:w-28"
              aria-hidden="true"
            />
          </div>

          <h1 className="bg-gradient-to-r from-white via-violet-200 to-amber-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl lg:text-5xl min-[120rem]:text-7xl min-[160rem]:text-8xl">
            {t('title')}
          </h1>

          <p className="mt-3 text-sm leading-relaxed font-medium bg-gradient-to-r from-slate-200 via-violet-200 to-amber-200 bg-clip-text text-transparent sm:text-base min-[120rem]:text-2xl min-[160rem]:text-4xl">
            {t('subtitle')}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          aria-busy={loading}
          className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-xl sm:p-8 min-[120rem]:p-10 min-[160rem]:p-16"
        >

          <div>
            <label
              htmlFor="room-code"
              className="mb-3 flex items-center gap-2 text-sm font-bold text-violet-100 min-[120rem]:text-2xl min-[160rem]:text-3xl"
            >
              <Hash size={17} className="text-violet-400" />
              {t('code')}
            </label>

            <input
              id="room-code"
              type="text"
              value={code}
              maxLength={6}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={loading}
              required
              aria-describedby="code-hint"
              placeholder={t('codePlaceholder')}
              onChange={(event) => {
                setCode(
                  event.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 6),
                );
                setError(null);
              }}
              className="w-full rounded-2xl border border-violet-400/25 bg-slate-950/80 px-3 py-5 text-center font-mono text-3xl min-[120rem]:text-5xl min-[160rem]:text-7xl font-extrabold uppercase tracking-[0.18em] text-white outline-none transition-all placeholder:text-slate-700 focus:border-violet-400 focus:shadow-[0_0_25px_rgba(124,58,237,0.2)]"
            />

            <p
              id="code-hint"
              className="mt-3 text-xs leading-relaxed text-slate-400 min-[120rem]:text-lg min-[160rem]:text-2xl"
            >
              {t('codeHint')}
            </p>
          </div>

          <div className="border-t border-white/10 pt-6">

            <label
              htmlFor="nickname"
              className="mb-3 flex items-center gap-2 text-sm font-bold text-violet-100 min-[120rem]:text-2xl min-[160rem]:text-3xl"
            >
              <UserRound size={17} className="text-cyan-400" />
              {t('nickname')}
            </label>

            <input
              id="nickname"
              type="text"
              value={nickname}
              minLength={2}
              maxLength={20}
              autoComplete="nickname"
              disabled={loading}
              required
              placeholder={t('nicknamePlaceholder')}
              onChange={(event) => {
                setNickname(event.target.value);
                setError(null);
              }}
              className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-4 py-4 text-base min-[120rem]:py-6 min-[120rem]:text-2xl min-[160rem]:text-4xl text-white outline-none transition-all placeholder:text-slate-600 focus:border-cyan-400"
            />

            <div className="mt-2 text-right text-xs text-slate-400 min-[120rem]:text-lg min-[160rem]:text-2xl">
              {nickname.length}/20
            </div>

          </div>

          <AvatarSelector
                value={avatar}
                onChange={setAvatar}
                disabled={loading}
              />

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !validCode || !validNickname}
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-5 text-lg min-[120rem]:py-7 min-[120rem]:text-3xl min-[160rem]:text-4xl font-bold text-white shadow-[0_0_35px_rgba(124,58,237,0.35)] transition-all hover:brightness-125 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <LoaderCircle size={22} className="animate-spin" />
            ) : (
              <Zap size={24} className="text-amber-400 min-[120rem]:h-10 min-[120rem]:w-10 min-[160rem]:h-14 min-[160rem]:w-14" />
            )}

            {loading ? t('joining') : t('join')}
          </button>
        </form>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Wifi size={15} className="text-cyan-400" />
          Quiz Arena
        </div>

      </section>
    </main>
  );
}
