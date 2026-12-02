'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Monitor,
  Globe2,
  Zap,
  ArrowLeft,
  ChevronDown,
  LoaderCircle,
  UserRound,
  Bot,
  Users,
} from 'lucide-react';

import { Link, useRouter } from '@/i18n/navigation';
import { ArenaLogo } from '@/components/ui/arena-logo';
import {
  AvatarSelector,
  type HumanAvatar,
} from '@/components/ui/avatar-selector';
import { ArenaBackground } from '@/components/home/arena-background';
import { LanguageSwitcher } from '@/components/layout/language-switcher';

import {
  api,
  type AvailableCategory,
} from '@/lib/api';
import { saveSession } from '@/lib/session';

import type {
  GameMode,
  Language,
  DifficultySelection,
  BotProfileId,
  RoomConfigurationInput,
} from '@/lib/types';

const botProfiles: {
  id: BotProfileId;
  name: string;
  level: number;
}[] = [
  { id: 'nova', name: 'NOVA', level: 1 },
  { id: 'echo', name: 'ECHO', level: 1 },
  { id: 'atlas', name: 'ATLAS', level: 2 },
  { id: 'orion', name: 'ORION', level: 2 },
  { id: 'phoenix', name: 'PHOENIX', level: 3 },
  { id: 'viper', name: 'VIPER', level: 3 },
  { id: 'titan', name: 'TITAN', level: 4 },
  { id: 'omega', name: 'OMEGA', level: 4 },
];

const modeLabels = {
  fr: {
    training: 'Entraînement solo',
    trainingDescription: 'Teste tes connaissances',
    battle: 'Compétition solo',
    battleDescription: 'Affronte les robots',
    hybrid: 'Compétition hybride',
    hybridDescription: 'Humains et robots',
    nickname: 'Ton pseudonyme',
    bots: 'Choisir les adversaires',
    total: 'Participants au total',
    hostPlays: 'Participer également au jeu',
    levels: ['Débutant', 'Intermédiaire', 'Expert', 'Légende'],
  },
  en: {
    training: 'Solo training',
    trainingDescription: 'Test your knowledge',
    battle: 'Solo competition',
    battleDescription: 'Challenge the bots',
    hybrid: 'Hybrid competition',
    hybridDescription: 'Humans and bots',
    nickname: 'Your nickname',
    bots: 'Choose your opponents',
    total: 'Total participants',
    hostPlays: 'Join as a player',
    levels: ['Beginner', 'Intermediate', 'Expert', 'Legend'],
  },
  de: {
    training: 'Einzeltraining',
    trainingDescription: 'Teste dein Wissen',
    battle: 'Solo-Wettbewerb',
    battleDescription: 'Tritt gegen Bots an',
    hybrid: 'Hybrid-Wettbewerb',
    hybridDescription: 'Menschen und Bots',
    nickname: 'Dein Spitzname',
    bots: 'Gegner auswählen',
    total: 'Teilnehmer insgesamt',
    hostPlays: 'Selbst mitspielen',
    levels: ['Anfänger', 'Fortgeschritten', 'Experte', 'Legende'],
  },
} as const;

const reconfigurationLabels = {
  fr: {
    title: 'Nouvelle configuration',
    subtitle: 'Ajuste les paramètres sans quitter la session.',
    start: 'Démarrer la nouvelle partie',
    starting: 'Démarrage en cours...',
    back: 'Retour aux résultats',
    error: 'Impossible de démarrer la nouvelle partie. Réessaie.',
  },
  en: {
    title: 'New configuration',
    subtitle: 'Adjust the settings without leaving the session.',
    start: 'Start the new game',
    starting: 'Starting game...',
    back: 'Back to results',
    error: 'Unable to start the new game. Please try again.',
  },
  de: {
    title: 'Neue Konfiguration',
    subtitle: 'Passe die Einstellungen an, ohne die Sitzung zu verlassen.',
    start: 'Neue Partie starten',
    starting: 'Partie wird gestartet...',
    back: 'Zurück zu den Ergebnissen',
    error: 'Die neue Partie konnte nicht gestartet werden. Bitte erneut versuchen.',
  },
} as const;

const categoryLabels = {
  fr: {
    title: 'Catégories',
    all: 'Toutes les catégories',
    available: 'Questions disponibles',
    insufficient: 'Nombre de questions insuffisant pour cette configuration.',
    loading: 'Chargement des catégories...',
    error: 'Impossible de charger les catégories.',
    retry: 'Réessayer',
  },
  en: {
    title: 'Categories',
    all: 'All categories',
    available: 'Available questions',
    insufficient: 'Not enough questions for this configuration.',
    loading: 'Loading categories...',
    error: 'Unable to load categories.',
    retry: 'Retry',
  },
  de: {
    title: 'Kategorien',
    all: 'Alle Kategorien',
    available: 'Verfügbare Fragen',
    insufficient: 'Nicht genügend Fragen für diese Konfiguration.',
    loading: 'Kategorien werden geladen...',
    error: 'Kategorien konnten nicht geladen werden.',
    retry: 'Erneut versuchen',
  },
} as const;

const fieldClass =
  'w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 min-[120rem]:py-5 min-[120rem]:text-2xl min-[160rem]:text-3xl text-white outline-none transition-colors focus:border-violet-400';

const labelClass =
  'mb-3 block text-sm min-[120rem]:text-xl min-[160rem]:text-2xl font-semibold text-slate-300';

interface CreateRoomScreenProps {
  reconfiguration?: {
    initial: RoomConfigurationInput;
    humanCount: number;
    onSubmit: (configuration: RoomConfigurationInput) => Promise<void>;
    onCancel: () => void;
  };
}

export function CreateRoomScreen({
  reconfiguration,
}: CreateRoomScreenProps = {}) {
  const initial = reconfiguration?.initial;
  const isReconfiguration = Boolean(reconfiguration);
  const t = useTranslations('CreateRoom');
  const common = useTranslations('Common');
  const difficultyT = useTranslations('Difficulty');

  const locale = useLocale();
  const router = useRouter();

  const reconfigurationT =
    reconfigurationLabels[locale as Language]
    ?? reconfigurationLabels.fr;

  const labels = modeLabels[locale as Language]
    ?? modeLabels.fr;

  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState<HumanAvatar>('male');

  const [hostPlays, setHostPlays] =
    useState(false);

  const [soloProjection, setSoloProjection] =
    useState(false);

  const [selectedBots, setSelectedBots] =
    useState<BotProfileId[]>(initial?.botProfileIds ?? ['nova']);

  const [mode, setMode] = useState<GameMode>(initial?.mode ?? 'LOCAL');
  const [modesOpen, setModesOpen] = useState(false);

  const [language, setLanguage] = useState<Language>(
    initial?.language ?? (locale as Language),
  );
  const [maxPlayers, setMaxPlayers] = useState(initial?.maxPlayers ?? 8);
  const [questionCount, setQuestionCount] = useState(initial?.questionCount ?? 10);
  const [difficulty, setDifficulty] =
    useState<DifficultySelection>(initial?.difficulty ?? 'MIXED');
  const [buzzTimeSeconds, setBuzzTimeSeconds] = useState(initial?.buzzTimeSeconds ?? 15);
  const [answerTimeSeconds, setAnswerTimeSeconds] = useState(initial?.answerTimeSeconds ?? 10);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitting = useRef(false);

  const categoryT =
    categoryLabels[locale as Language]
    ?? categoryLabels.fr;

  const [categories, setCategories] =
    useState<AvailableCategory[]>([]);

  const [selectedCategories, setSelectedCategories] =
    useState<string[]>(initial?.categoryIds ?? []);

  const [loadedLanguage, setLoadedLanguage] =
    useState<Language | null>(null);

  const [categoriesLoading, setCategoriesLoading] =
    useState(true);

  const [categoriesError, setCategoriesError] =
    useState(false);

  const [categoryReload, setCategoryReload] =
    useState(0);

  useEffect(() => {
    let active = true;

    setCategoriesLoading(true);
    setCategoriesError(false);
    setLoadedLanguage(null);
    setCategories([]);

    api.getCategories(language)
      .then(result => {
        if (!active) return;

        setCategories(result);
        setLoadedLanguage(language);
      })
      .catch(() => {
        if (active) {
          setCategoriesError(true);
        }
      })
      .finally(() => {
        if (active) {
          setCategoriesLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [language, categoryReload]);

  const availableQuestions = categories
    .filter(category =>
      selectedCategories.length === 0 ||
      selectedCategories.includes(category.id),
    )
    .reduce(
      (total, category) =>
        total + category.availability[difficulty],
      0,
    );

  const configurationReady =
    !categoriesLoading &&
    !categoriesError &&
    loadedLanguage === language &&
    availableQuestions >= questionCount;

  function toggleCategory(id: string) {
    setSelectedCategories(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id],
    );
  }

  const usesBots =
    mode === 'SOLO_BATTLE' ||
    mode === 'HYBRID';

  const isSolo =
    mode === 'SOLO_TRAINING' ||
    mode === 'SOLO_BATTLE';

  const joinsAsPlayer =
    (isSolo && !soloProjection) ||
    mode === 'ONLINE' ||
    mode === 'HYBRID' ||
    (mode === 'LOCAL' && hostPlays);

  const botCount =
    usesBots ? selectedBots.length : 0;

  const totalPlayers =
    mode === 'SOLO_TRAINING'
      ? 1
      : mode === 'SOLO_BATTLE'
        ? 1 + botCount
        : mode === 'HYBRID'
          ? Math.max(maxPlayers, botCount + (reconfiguration?.humanCount ?? 1))
          : maxPlayers;

  const capacityValid =
    totalPlayers <= 8 &&
    totalPlayers - botCount >= (reconfiguration?.humanCount ?? 1);

  function toggleBot(id: BotProfileId) {
    setSelectedBots(previous => {
      if (previous.includes(id)) {
        return previous.length === 1
          ? previous
          : previous.filter(item => item !== id);
      }

      return previous.length < Math.min(7, 8 - (reconfiguration?.humanCount ?? 1))
        ? [...previous, id]
        : previous;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      submitting.current ||
      !configurationReady ||
      !capacityValid
    ) return;

    submitting.current = true;
    setLoading(true);
    setError(null);

    try {
      const configuration: RoomConfigurationInput = {
        mode,
        language,
        maxPlayers: totalPlayers,
        botCount,
        botProfileIds: usesBots
          ? selectedBots
          : [],
        categoryIds: selectedCategories,
        questionCount,
        difficulty,
        buzzTimeSeconds,
        answerTimeSeconds,
      };

      if (reconfiguration) {
        await reconfiguration.onSubmit(configuration);
        submitting.current = false;
        setLoading(false);
        return;
      }

      const room = await api.createRoom(configuration);

      saveSession({
        roomCode: room.code,
        role: 'HOST',
        token: room.hostToken,
      });

      if (joinsAsPlayer) {
        const player = await api.joinRoom({
          code: room.code,
          nickname: nickname.trim(),
          avatar,
        });

        saveSession({
          roomCode: room.code,
          role: 'PLAYER',
          token: player.sessionToken,
          playerId: player.player.id,
        });
      }

      router.push(`/lobby/${room.code}`);
    } catch {
      setError(isReconfiguration ? reconfigurationT.error : t('error'));
      submitting.current = false;
      setLoading(false);
    }
  }

  const modes = [
    {
      value: 'SOLO_TRAINING' as const,
      icon: UserRound,
      label: labels.training,
      description: labels.trainingDescription,
    },
    {
      value: 'SOLO_BATTLE' as const,
      icon: Bot,
      label: labels.battle,
      description: labels.battleDescription,
    },
    {
      value: 'HYBRID' as const,
      icon: Users,
      label: labels.hybrid,
      description: labels.hybridDescription,
    },
    {
      value: 'LOCAL' as const,
      icon: Monitor,
      label: t('local'),
      description: t('localDescription'),
    },
    {
      value: 'ONLINE' as const,
      icon: Globe2,
      label: t('online'),
      description: t('onlineDescription'),
    },
  ];

  const activeMode = modes.find(item => item.value === mode) ?? modes[0];
  const ActiveModeIcon = activeMode.icon;

  const difficulties = [
    { value: 'EASY', label: difficultyT('easy') },
    { value: 'MEDIUM', label: difficultyT('medium') },
    { value: 'HARD', label: difficultyT('hard') },
    { value: 'MIXED', label: t('mixed') },
  ] as const;

  return (
    <main className="qa-create relative min-h-dvh overflow-hidden">
      <ArenaBackground />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl min-[120rem]:max-w-[94vw] items-center justify-between gap-3 px-4 py-4 sm:px-10 sm:py-6">
        <div className="min-[120rem]:origin-left min-[120rem]:scale-125 min-[160rem]:scale-150"><ArenaLogo /></div>
        {!isReconfiguration && <LanguageSwitcher />}
      </header>

      <section className="relative z-10 mx-auto w-full max-w-3xl lg:max-w-7xl min-[120rem]:max-w-[94vw] px-4 pb-12 pt-4 sm:px-6">

        {reconfiguration ? (
          <button
            type="button"
            disabled={loading}
            onClick={reconfiguration.onCancel}
            className="mb-6 inline-flex items-center gap-2 text-sm min-[120rem]:text-xl min-[160rem]:text-2xl text-slate-400 transition-colors hover:text-white disabled:opacity-50"
          >
            <ArrowLeft size={18} />
            {reconfigurationT.back}
          </button>
        ) : (
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 text-sm min-[120rem]:text-xl min-[160rem]:text-2xl text-slate-400 transition-colors hover:text-white"
          >
            <ArrowLeft size={18} />
            {common('back')}
          </Link>
        )}

        <div className="mb-8">
          <h1 className="bg-gradient-to-r from-white via-violet-200 to-amber-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-5xl min-[120rem]:text-7xl min-[160rem]:text-8xl">
            {isReconfiguration ? reconfigurationT.title : t('title')}
          </h1>

          <p className="mt-3 font-medium bg-gradient-to-r from-slate-200 via-violet-200 to-amber-200 bg-clip-text text-transparent min-[120rem]:text-2xl min-[160rem]:text-4xl">
            {isReconfiguration ? reconfigurationT.subtitle : t('subtitle')}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          aria-busy={loading}
          className="space-y-7 rounded-3xl border border-white/10 bg-slate-900/70 p-5 shadow-2xl backdrop-blur-xl sm:p-8"
        >

          <fieldset disabled={loading || isReconfiguration}>
            <legend className={labelClass}>
              {t('mode')}
            </legend>

            <button
              type="button"
              aria-expanded={modesOpen}
              onClick={() => setModesOpen(value => !value)}
              className="flex w-full items-center gap-3 rounded-xl border border-violet-400/50 bg-violet-500/15 p-4 text-left sm:hidden"
            >
              <ActiveModeIcon size={28} className="shrink-0 text-violet-300" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-white">
                  {activeMode.label}
                </span>
                <span className="mt-1 block text-xs text-slate-300">
                  {activeMode.description}
                </span>
              </span>
              <ChevronDown
                className={`shrink-0 text-violet-300 transition-transform ${
                  modesOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <div className={`grid-cols-2 gap-3 sm:grid md:grid-cols-3 lg:grid-cols-5 min-[120rem]:gap-6 ${
              modesOpen ? 'mt-3 grid sm:mt-0' : 'hidden'
            }`}>
              {modes.map(({ value, icon: Icon, label, description }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  onClick={() => {
                    setMode(value);
                    setModesOpen(false);
                  }}
                  className={`flex flex-col items-center gap-3 rounded-2xl border p-4 text-center transition-all sm:p-6 min-[120rem]:p-8 ${
                    mode === value
                      ? 'border-violet-400 bg-violet-500/15 shadow-[0_0_25px_rgba(124,58,237,0.2)]'
                      : 'border-white/10 bg-white/5 hover:border-white/30'
                  }`}
                >
                  <Icon
                    size={30}
                    style={{ flexShrink: 0 }}
                    className={`min-[120rem]:h-12 min-[120rem]:w-12 min-[160rem]:h-16 min-[160rem]:w-16 ${
                      mode === value
                        ? 'text-violet-300'
                        : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />

                  <span className="font-bold bg-gradient-to-r from-white via-violet-200 to-amber-200 bg-clip-text text-transparent min-[120rem]:text-2xl min-[160rem]:text-3xl">
                    {label}
                  </span>

                  <span className="text-xs min-[120rem]:text-lg min-[160rem]:text-2xl leading-relaxed text-slate-400 sm:text-sm">
                    {description}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          {!isReconfiguration && mode === 'LOCAL' && (
            <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
              <input
                type="checkbox"
                checked={hostPlays}
                disabled={loading}
                onChange={event =>
                  setHostPlays(event.target.checked)
                }
                className="h-5 w-5 accent-violet-500"
              />
              {labels.hostPlays}
            </label>
          )}

          {!isReconfiguration && isSolo && (
            <label className="flex items-start gap-3 rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-4">
              <input
                type="checkbox"
                checked={soloProjection}
                disabled={loading}
                onChange={event =>
                  setSoloProjection(event.target.checked)
                }
                className="mt-1 h-5 w-5 shrink-0 accent-violet-500"
              />

              <span className="flex flex-col gap-1">
                <span className="font-bold text-cyan-200">
                  {({
                    fr: 'Mode projection TV / PC',
                    en: 'TV / PC projection mode',
                    de: 'TV- / PC-Projektionsmodus',
                  })[locale as Language]}
                </span>

                <span className="text-sm text-slate-400">
                  {({
                    fr: 'Affiche le jeu sur grand écran et utilise ton téléphone comme manette.',
                    en: 'Display the game on a big screen and use your phone as a controller.',
                    de: 'Zeige das Spiel auf einem großen Bildschirm und nutze dein Smartphone als Controller.',
                  })[locale as Language]}
                </span>
              </span>
            </label>
          )}

          {!isReconfiguration && joinsAsPlayer && (
            <div>
              <label
                htmlFor="host-nickname"
                className={labelClass}
              >
                {labels.nickname}
              </label>

              <input
                id="host-nickname"
                value={nickname}
                disabled={loading}
                required
                minLength={2}
                maxLength={20}
                pattern=".*[^ ].*"
                autoComplete="off"
                onChange={event =>
                  setNickname(event.target.value)
                }
                className={fieldClass}
              />

              <AvatarSelector
                value={avatar}
                onChange={setAvatar}
                disabled={loading}
              />
            </div>
          )}

          {usesBots && (
            <fieldset disabled={loading}>
              <legend className={labelClass}>
                {labels.bots} — {botCount}/7
              </legend>

              <details className="group rounded-xl border border-white/10 bg-white/5">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 font-semibold text-slate-200 [&::-webkit-details-marker]:hidden">
                  <span>
                    {botProfiles
                      .filter(bot => selectedBots.includes(bot.id))
                      .map(bot => bot.name)
                      .join(', ')}
                  </span>
                  <ChevronDown className="shrink-0 transition-transform group-open:rotate-180" />
                </summary>

                <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-4">
                {botProfiles.map(bot => (
                  <button
                    key={bot.id}
                    type="button"
                    aria-pressed={selectedBots.includes(bot.id)}
                    onClick={() => toggleBot(bot.id)}
                    className={`min-h-20 rounded-xl border p-3 text-center ${
                      selectedBots.includes(bot.id)
                        ? 'border-cyan-400 bg-cyan-400/15'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <span className="block font-black">
                      {bot.name}
                    </span>

                    <span className="mt-2 block text-xs min-[120rem]:text-lg min-[160rem]:text-2xl text-slate-400">
                      {labels.levels[bot.level - 1]}
                    </span>
                  </button>
                ))}
              </div>
            </details>
            </fieldset>
          )}

          <div className="grid min-w-0 gap-6 lg:grid-cols-2 min-[120rem]:gap-10">
            <div className="min-w-0 space-y-6">
          <div>
            <label htmlFor="game-language" className={labelClass}>
              {t('language')}
            </label>

            <select
              id="game-language"
              value={language}
              disabled={loading}
              onChange={(e) => {
                setSelectedCategories([]);
                setLanguage(e.target.value as Language);
              }}
              className={fieldClass}
            >
              <option value="fr">Français</option>
              <option value="en">English</option>
              <option value="de">Deutsch</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="max-players" className={labelClass}>
                {labels.total}
              </label>

              <select
                id="max-players"
                value={totalPlayers}
                disabled={loading || isSolo}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className={fieldClass}
              >
                {(isSolo
                  ? [totalPlayers]
                  : [2, 3, 4, 5, 6, 7, 8].filter(
                      number =>
                        number >= botCount + (reconfiguration?.humanCount ?? 1) &&
                        (mode !== 'HYBRID' || number > botCount),
                    )
                ).map((number) => (
                  <option key={number} value={number}>
                    {number}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="question-count" className={labelClass}>
                {t('questionCount')}
              </label>

              <select
                id="question-count"
                value={questionCount}
                disabled={loading}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className={fieldClass}
              >
                {[5, 10, 15, 20, 25, 30, 40, 50].map((number) => (
                  <option key={number} value={number}>
                    {number}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <fieldset disabled={loading}>
            <legend className={labelClass}>
              {t('difficulty')}
            </legend>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {difficulties.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={difficulty === value}
                  onClick={() => setDifficulty(value)}
                  className={`rounded-xl border px-3 py-3 text-sm min-[120rem]:text-xl min-[160rem]:text-2xl font-semibold transition-all ${
                    difficulty === value
                      ? 'border-violet-400 bg-violet-600 text-white'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

            </div>

            <div className="min-w-0 space-y-6">
          <fieldset disabled={loading}>
            <legend className={labelClass}>
              {categoryT.title}
            </legend>

            {categoriesLoading ? (
              <p className="text-sm min-[120rem]:text-xl min-[160rem]:text-2xl text-slate-400">
                {categoryT.loading}
              </p>
            ) : categoriesError ? (
              <div className="space-y-3">
                <p className="text-sm min-[120rem]:text-xl min-[160rem]:text-2xl text-red-300">
                  {categoryT.error}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setCategoryReload(value => value + 1)
                  }
                  className="rounded-xl border border-white/20 px-4 py-2"
                >
                  {categoryT.retry}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <details className="group rounded-xl border border-violet-400/40 bg-violet-500/10">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 font-bold text-violet-100 min-[120rem]:text-2xl [&::-webkit-details-marker]:hidden">
                    <span>
                      {selectedCategories.length === 0
                        ? categoryT.all
                        : `${categoryT.title}: ${selectedCategories.length} / ${categories.length}`}
                    </span>
                    <ChevronDown className="shrink-0 transition-transform group-open:rotate-180 min-[120rem]:h-8 min-[120rem]:w-8" />
                  </summary>

                  <div className="space-y-3 border-t border-white/10 p-3">

                <button
                  type="button"
                  aria-pressed={
                    selectedCategories.length === 0
                  }
                  onClick={() =>
                    setSelectedCategories([])
                  }
                  className={`w-full rounded-xl border p-4 font-bold ${
                    selectedCategories.length === 0
                      ? 'border-violet-400 bg-violet-500/20'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  {categoryT.all}
                </button>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {categories.map(category => {
                    const count =
                      category.availability[difficulty];

                    const selected =
                      selectedCategories.includes(
                        category.id,
                      );

                    return (
                      <button
                        key={category.id}
                        type="button"
                        disabled={count === 0 && !selected}
                        aria-pressed={selected}
                        onClick={() =>
                          toggleCategory(category.id)
                        }
                        className={`rounded-xl border p-3 text-left transition-colors disabled:opacity-30 ${
                          selected
                            ? 'border-cyan-400 bg-cyan-400/10'
                            : 'border-white/10 bg-white/5'
                        }`}
                      >
                        <span className="block text-sm min-[120rem]:text-xl min-[160rem]:text-2xl font-bold">
                          {category.name}
                        </span>

                        <span className="mt-2 block text-xs min-[120rem]:text-lg min-[160rem]:text-2xl text-slate-400">
                          {count} / {categoryT.available.toLowerCase()}
                        </span>
                      </button>
                    );
                  })}
                </div>

                  </div>
                </details>

                <div className={`rounded-xl border p-4 ${
                  configurationReady
                    ? 'border-green-500/30 bg-green-500/10'
                    : 'border-amber-500/30 bg-amber-500/10'
                }`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm min-[120rem]:text-xl min-[160rem]:text-2xl">
                      {categoryT.available}
                    </span>

                    <span className="font-black tabular-nums">
                      {availableQuestions} / {questionCount}
                    </span>
                  </div>

                  {!configurationReady && (
                    <p className="mt-2 text-xs min-[120rem]:text-lg min-[160rem]:text-2xl text-amber-300">
                      {categoryT.insufficient}
                    </p>
                  )}
                </div>
              </div>
            )}
          </fieldset>

          <div className="border-t border-white/10 pt-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <label htmlFor="buzz-time" className="text-sm min-[120rem]:text-xl min-[160rem]:text-2xl font-semibold text-slate-300">
                {t('buzzTime')}
              </label>

              <span className="font-bold text-cyan-300">
                {t('seconds', { count: buzzTimeSeconds })}
              </span>
            </div>

            <input
              id="buzz-time"
              type="range"
              min={5}
              max={30}
              step={5}
              value={buzzTimeSeconds}
              disabled={loading}
              onChange={(e) => setBuzzTimeSeconds(Number(e.target.value))}
              className="w-full cursor-pointer accent-violet-500"
            />
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <label htmlFor="answer-time" className="text-sm min-[120rem]:text-xl min-[160rem]:text-2xl font-semibold text-slate-300">
                {t('answerTime')}
              </label>

              <span className="font-bold text-cyan-300">
                {t('seconds', { count: answerTimeSeconds })}
              </span>
            </div>

            <input
              id="answer-time"
              type="range"
              min={5}
              max={30}
              step={5}
              value={answerTimeSeconds}
              disabled={loading}
              onChange={(e) => setAnswerTimeSeconds(Number(e.target.value))}
              className="w-full cursor-pointer accent-violet-500"
            />
          </div>

            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm min-[120rem]:text-xl min-[160rem]:text-2xl text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !configurationReady || !capacityValid}
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-5 text-lg min-[120rem]:text-2xl min-[160rem]:text-4xl font-bold text-white shadow-[0_0_35px_rgba(124,58,237,0.35)] transition-all hover:brightness-125 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <LoaderCircle size={22} className="animate-spin" />
            ) : (
              <Zap size={24} className="text-amber-400" />
            )}

            {isReconfiguration
              ? (loading ? reconfigurationT.starting : reconfigurationT.start)
              : (loading ? t('creating') : t('create'))}
          </button>

        </form>
      </section>
    </main>
  );
}
