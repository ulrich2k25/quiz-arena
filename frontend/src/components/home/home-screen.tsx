'use client';

import { useState } from 'react';

import {
  arenaAudioDirector,
} from '@/lib/audio/arena-audio-director';

import { motion, MotionConfig } from 'motion/react';
import {
  Zap,
  Users,
  Smartphone,
  Plus,
  ArrowRight,
  Timer,
  Power,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ArenaLogo } from '@/components/ui/arena-logo';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { ArenaBackground } from './arena-background';

export function HomeScreen() {
  const t = useTranslations('Home');

  const [confirmExit, setConfirmExit] = useState(false);
  const [exited, setExited] = useState(false);

  function exitApplication() {
    arenaAudioDirector.setEnabled(false);
    arenaAudioDirector.reset();

    setConfirmExit(false);
    setExited(true);

    // Browsers only allow closing certain windows.
    window.close();
  }

  const features = [
    { icon: Users, label: t('players') },
    { icon: Timer, label: t('realTime') },
    { icon: Smartphone, label: t('smartphone') },
  ];

  if (exited) {
    return (
      <main className="relative flex min-h-dvh items-center justify-center bg-[#070B18] p-5 text-white">
        <ArenaBackground />

        <section className="relative z-10 w-full max-w-lg rounded-3xl border border-violet-400/30 bg-[#10162A]/95 p-6 text-center sm:p-10">

          <Power
            size={44}
            className="mx-auto mb-5 text-cyan-300"
            aria-hidden="true"
          />

          <h1 className="break-words text-3xl font-black">
            {t('closedTitle')}
          </h1>

          <p className="mt-4 text-slate-400">
            {t('closedDescription')}
          </p>

          <button
            type="button"
            onClick={() => setExited(false)}
            className="mt-8 min-h-12 w-full rounded-2xl bg-violet-600 px-5 py-3 font-bold text-white"
          >
            {t('reopenApp')}
          </button>

        </section>
      </main>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative flex min-h-dvh flex-col overflow-hidden">
        <ArenaBackground />

        <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-10 sm:py-6">
          <ArenaLogo />
          <LanguageSwitcher />
        </header>

        <section className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-8 lg:py-10 text-center">

          <motion.div
            initial={false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="mb-5 flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-[32px] border border-violet-400/30 bg-violet-500/15 shadow-[0_0_70px_rgba(124,58,237,0.4)]"
          >
            <Zap
              size={44}
              fill="currentColor"
              className="text-amber-400"
              aria-hidden="true"
            />
          </motion.div>

          <motion.h1
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="max-w-5xl bg-gradient-to-r from-white via-violet-200 to-amber-400 bg-clip-text text-balance text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl lg:text-7xl"
          >
            {t('title')}
          </motion.h1>

          <motion.p
            initial={false}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
            className="mt-4 sm:mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-xl"
          >
            {t('subtitle')}
          </motion.p>

          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-6 sm:mt-8 flex w-full max-w-xl flex-col gap-4 sm:flex-row"
          >
            <Link
              href="/create"
              className="group flex flex-1 items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-5 text-lg font-bold text-white shadow-[0_0_35px_rgba(124,58,237,0.4)] transition-all hover:scale-[1.03] hover:brightness-125 active:scale-95"
            >
              <Plus size={24} aria-hidden="true" />
              {t('createGame')}
            </Link>

            <Link
              href="/join"
              className="group flex flex-1 items-center justify-center gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-400/5 px-6 py-5 text-lg font-bold text-cyan-300 backdrop-blur-xl transition-all hover:scale-[1.03] hover:bg-cyan-400/15 active:scale-95"
            >
              {t('joinGame')}
              <ArrowRight size={22} aria-hidden="true" />
            </Link>
          </motion.div>

          <button
            type="button"
            onClick={() => setConfirmExit(true)}
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-2 text-sm font-semibold text-slate-400 transition-colors hover:border-red-400/40 hover:text-red-300"
          >
            <Power size={17} aria-hidden="true" />
            {t('quitApp')}
          </button>

          <div className="mt-6 sm:mt-10 grid w-full max-w-4xl grid-cols-3 gap-2 sm:gap-4">
            {features.map(({ icon: Icon, label }, index) => (
              <motion.div
                key={label}
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + index * 0.1 }}
                className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-2 sm:p-4 backdrop-blur-xl"
              >
                <Icon size={28} className="text-violet-400" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-slate-300">
                  {label}
                </span>
              </motion.div>
            ))}
          </div>
        </section>

        <footer className="relative z-10 py-6 text-center text-xs tracking-widest text-slate-500">
          QUIZ ARENA &copy; {new Date().getFullYear()}
        </footer>
        {confirmExit && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#070B18]/80 p-4 backdrop-blur-md"
            onKeyDown={event => {
              if (event.key === 'Escape') {
                setConfirmExit(false);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="exit-dialog-title"
              className="w-full max-w-md rounded-3xl border border-white/15 bg-[#10162A] p-6 text-center shadow-2xl"
            >
              <Power
                size={36}
                className="mx-auto mb-4 text-slate-300"
                aria-hidden="true"
              />

              <h2
                id="exit-dialog-title"
                className="break-words text-2xl font-black text-white"
              >
                {t('quitTitle')}
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                {t('quitDescription')}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setConfirmExit(false)}
                  className="min-h-12 rounded-xl border border-white/15 px-3 py-3 font-bold text-white"
                >
                  {t('quitCancel')}
                </button>

                <button
                  type="button"
                  onClick={exitApplication}
                  className="min-h-12 rounded-xl border border-red-400/30 bg-red-500/15 px-3 py-3 font-bold text-red-300"
                >
                  {t('quitConfirm')}
                </button>
              </div>

            </section>
          </div>
        )}

      </main>
    </MotionConfig>
  );
}
