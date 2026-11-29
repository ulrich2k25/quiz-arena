'use client';

import { useEffect, useState } from 'react';

import {
  Volume2,
  VolumeX,
  Music,
  X,
} from 'lucide-react';

import {
  arenaAudio,
  type ArenaSound,
} from '@/lib/audio/arena-audio-engine';

const soundTests: {
  id: ArenaSound;
  label: string;
  icon: string;
}[] = [
  { id: 'INTRO', label: 'Introduction', icon: '🎬' },
  { id: 'COUNTDOWN', label: 'Countdown', icon: '⏱️' },
  { id: 'BUZZ_OPEN', label: 'Buzz open', icon: '⚡' },
  { id: 'BUZZ_ACCEPTED', label: 'Buzz accepted', icon: '🔔' },
  { id: 'CORRECT', label: 'Correct', icon: '✅' },
  { id: 'INCORRECT', label: 'Incorrect', icon: '❌' },
  { id: 'TIMEOUT', label: 'Timeout', icon: '⌛' },
  { id: 'VICTORY', label: 'Victory', icon: '🏆' },
];

export function ArenaAudioControls() {
  const [open, setOpen] = useState(false);
  const [initialized, setInitialized] =
    useState(false);

  const [volume, setVolume] = useState(0.65);
  const [muted, setMuted] = useState(false);
  const [suspense, setSuspense] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    setVolume(arenaAudio.getVolume());
    setMuted(arenaAudio.isMuted());

    return () => {
      arenaAudio.stopSuspense();
    };
  }, []);

  const initializeAudio = async () => {
    const success =
      await arenaAudio.initialize();

    setInitialized(success);

    setError(
      success
        ? null
        : 'Audio unavailable. Please try again.',
    );

    return success;
  };

  const playSound = async (sound: ArenaSound) => {
    const success = await initializeAudio();

    if (success) {
      arenaAudio.play(sound);
      setMuted(arenaAudio.isMuted());
    } else {
      setError('AudioContext could not be activated.');
    }
  };

  const toggleMute = async () => {
    const success = await initializeAudio();

    if (!success) return;

    const next = !muted;

    arenaAudio.setMuted(next);
    setMuted(next);
  };

  const changeVolume = (value: number) => {
    arenaAudio.setVolume(value);
    setVolume(value);
  };

  const toggleSuspense = async () => {
    const success = await initializeAudio();

    if (!success) return;

    if (suspense) {
      arenaAudio.stopSuspense();
    } else {
      arenaAudio.startSuspense();
    }

    setSuspense(!suspense);
  };

  return (
    <div className="absolute right-3 top-3 z-30 sm:right-5 sm:top-5">

      <div className="flex justify-end gap-2">

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute' : 'Mute'}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#070B18]/90 text-white backdrop-blur-md"
        >
          {muted ? (
            <VolumeX className="h-5 w-5" />
          ) : (
            <Volume2 className="h-5 w-5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label="Audio settings"
          aria-expanded={open}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-500/40 bg-[#070B18]/90 text-violet-300 backdrop-blur-md"
        >
          {open ? (
            <X className="h-5 w-5" />
          ) : (
            <Music className="h-5 w-5" />
          )}
        </button>

      </div>

      {open && (
        <section className="mt-3 max-h-[65dvh] w-[min(320px,calc(100vw-24px))] overflow-y-auto rounded-2xl border border-violet-500/30 bg-[#070B18]/95 p-4 shadow-2xl backdrop-blur-xl">

          <div className="flex items-center gap-2">
            <Music className="h-5 w-5 text-violet-400" />

            <h2 className="text-sm font-black tracking-wider text-white">
              ARENA AUDIO
            </h2>
          </div>

          {!initialized && (
            <button
              type="button"
              onClick={initializeAudio}
              className="mt-4 min-h-11 w-full rounded-xl bg-violet-600 text-sm font-bold text-white"
            >
              Enable audio
            </button>
          )}

          {error && (
            <p role="alert" className="mt-3 text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="mt-5">

            <label
              htmlFor="arena-volume"
              className="flex justify-between text-xs font-bold text-slate-300"
            >
              <span>MASTER VOLUME</span>
              <span>{Math.round(volume * 100)}%</span>
            </label>

            <input
              id="arena-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={event =>
                changeVolume(Number(event.target.value))
              }
              className="mt-3 w-full accent-violet-500"
            />

          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">

            {soundTests.map(sound => (
              <button
                key={sound.id}
                type="button"
                onClick={() => playSound(sound.id)}
                className="flex min-h-14 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left text-xs font-bold text-white transition-colors hover:border-cyan-400"
              >
                <span>{sound.icon}</span>
                {sound.label}
              </button>
            ))}

          </div>

          <button
            type="button"
            onClick={toggleSuspense}
            aria-pressed={suspense}
            className={`mt-3 min-h-11 w-full rounded-xl border text-xs font-bold uppercase ${
              suspense
                ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                : 'border-white/10 bg-white/5 text-slate-300'
            }`}
          >
            {suspense
              ? 'Stop suspense'
              : 'Start suspense'}
          </button>

        </section>
      )}
    </div>
  );
}
