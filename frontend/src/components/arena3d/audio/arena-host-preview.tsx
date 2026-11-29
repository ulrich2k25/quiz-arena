'use client';

import { useEffect, useState } from 'react';

import {
  Mic,
  X,
  Play,
  Square,
} from 'lucide-react';

import {
  arenaAudioDirector,
  type ArenaAudioEvent,
} from '@/lib/audio/arena-audio-director';

import {
  arenaVoice,
  type ArenaLanguage,
} from '@/lib/audio/arena-voice-engine';

const testEvents: {
  event: ArenaAudioEvent;
  label: string;
}[] = [
  { event: 'WELCOME', label: 'Welcome' },
  { event: 'GAME_START', label: 'Game start' },
  { event: 'BUZZ_OPEN', label: 'Buzz open' },
  { event: 'BUZZ_ACCEPTED', label: 'Player selected' },
  { event: 'CORRECT', label: 'Correct answer' },
  { event: 'INCORRECT', label: 'Incorrect answer' },
  { event: 'TIMEOUT', label: 'Timeout' },
  { event: 'LAST_QUESTION', label: 'Last question' },
  { event: 'NEW_LEADER', label: 'New leader' },
  { event: 'VICTORY', label: 'Victory' },
];

const questions: Record<ArenaLanguage, string> = {
  fr: 'Quelle est la capitale du Canada ?',
  en: 'What is the capital of Canada?',
  de: 'Was ist die Hauptstadt Kanadas?',
};

export function ArenaHostPreview() {
  const [open, setOpen] = useState(false);

  const [language, setLanguage] =
    useState<ArenaLanguage>('fr');

  const [nickname, setNickname] =
    useState('Alex');

  const [voices, setVoices] =
    useState<SpeechSynthesisVoice[]>([]);

  const [message, setMessage] =
    useState<string | null>(null);

  useEffect(() => {
    if (!arenaVoice.isSupported()) return;

    const synthesis = window.speechSynthesis;

    const refreshVoices = () => {
      setVoices(
        arenaVoice.getVoices(language)
          .filter(voice => voice.localService),
      );
    };

    refreshVoices();

    synthesis.addEventListener(
      'voiceschanged',
      refreshVoices,
    );

    return () => {
      synthesis.removeEventListener(
        'voiceschanged',
        refreshVoices,
      );
    };
  }, [language]);

  useEffect(() => {
    return () => {
      arenaAudioDirector.reset();
    };
  }, []);

  const playEvent = async (
    event: ArenaAudioEvent,
  ) => {
    setMessage(null);

    const ready =
      await arenaAudioDirector.initialize();

    if (!ready) {
      setMessage('Audio initialization failed.');
      return;
    }

    arenaAudioDirector.setLanguage(language);
    arenaAudioDirector.setEnabled(true);
    arenaAudioDirector.setVoiceEnabled(true);

    const player =
      nickname.trim() || 'Alex';

    if (!voices.length) {
      setMessage(
        'No local voice available for this language.',
      );
    }

    arenaAudioDirector.handleEvent(event, {
      player,
      points: 200,
      score: 1800,
      winners: [player],
      question: questions[language],
    });
  };

  const stop = () => {
    arenaAudioDirector.reset();
  };

  return (
    <div className="absolute right-3 top-17 z-30 sm:right-5 sm:top-20">

      <div className="flex justify-end">

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label="Host preview"
          aria-expanded={open}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/40 bg-[#070B18]/90 text-cyan-300 backdrop-blur-md"
        >
          {open ? (
            <X className="h-5 w-5" />
          ) : (
            <Mic className="h-5 w-5" />
          )}
        </button>

      </div>

      {open && (
        <section
          style={{
            WebkitOverflowScrolling: 'touch',
          }}
          onPointerDown={event => event.stopPropagation()}
          onPointerUp={event => event.stopPropagation()}
          className="mt-3 max-h-[55dvh] w-[min(340px,calc(100vw-24px))] overflow-y-auto overscroll-contain touch-pan-y pointer-events-auto rounded-2xl border border-cyan-400/30 bg-[#070B18]/95 p-4 shadow-2xl backdrop-blur-xl">

          <div className="flex items-center gap-2">
            <Mic className="h-5 w-5 text-cyan-300" />

            <h2 className="text-sm font-black tracking-widest text-white">
              ARENA HOST
            </h2>
          </div>

          {/* Language selection */}

          <div className="mt-4 grid grid-cols-3 gap-2">
            {(['fr', 'en', 'de'] as const)
              .map(item => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    stop();
                    setLanguage(item);
                    setMessage(null);
                  }}
                  aria-pressed={language === item}
                  className={`min-h-11 rounded-xl border text-sm font-bold uppercase ${
                    language === item
                      ? 'border-cyan-400 bg-cyan-400/15 text-cyan-300'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  {item}
                </button>
              ))}
          </div>

          {/* Local voice information */}

          <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3">

            <p className="text-xs font-bold text-slate-300">
              LOCAL VOICES: {voices.length}
            </p>

            {voices.length > 0 && (
              <p className="mt-2 break-words text-xs text-slate-400">
                {voices
                  .map(voice => voice.name)
                  .join(' · ')}
              </p>
            )}

          </div>

          {/* Participant identity */}

          <label
            htmlFor="host-preview-nickname"
            className="mt-4 block text-xs font-bold text-slate-400"
          >
            PARTICIPANT NAME
          </label>

          <input
            id="host-preview-nickname"
            value={nickname}
            maxLength={20}
            onChange={event =>
              setNickname(event.target.value)
            }
            className="mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-[#11172B] px-3 text-sm text-white outline-none focus:border-cyan-400"
          />

          {/* Question reading */}

          <button
            type="button"
            onClick={() => playEvent('QUESTION')}
            className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 text-sm font-bold text-cyan-300"
          >
            <Play className="h-4 w-4" />
            Read question
          </button>

          {/* Event simulations */}

          <div className="mt-3 grid grid-cols-2 gap-2">

            {testEvents.map(item => (
              <button
                key={item.event}
                type="button"
                onClick={() => playEvent(item.event)}
                className="min-h-12 rounded-xl border border-white/10 bg-white/5 px-2 text-xs font-bold text-slate-200 hover:border-violet-400"
              >
                {item.label}
              </button>
            ))}

          </div>

          {message && (
            <p
              role="status"
              className="mt-3 text-xs text-amber-300"
            >
              {message}
            </p>
          )}

          <button
            type="button"
            onClick={stop}
            className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 text-sm font-bold text-red-300"
          >
            <Square className="h-4 w-4" />
            Stop
          </button>

        </section>
      )}

    </div>
  );
}
