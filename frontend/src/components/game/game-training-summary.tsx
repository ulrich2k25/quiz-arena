'use client';

import type {
  PublicGameState,
  Language,
} from '@/lib/types';

import {
  getLiveGameLabels,
} from '@/lib/game/live-game-labels';

interface Props {
  game: PublicGameState;
  language: Language;
}

export function GameTrainingSummary({
  game,
  language,
}: Props) {
  const t = getLiveGameLabels(language);
  const player = game.leaderboard[0];

  const total = game.totalQuestions;

  const correct = Math.min(
    total,
    player?.correctAnswers ?? 0,
  );

  const incorrect = Math.max(
    0,
    Math.min(
      total - correct,
      player?.incorrectAnswers ?? 0,
    ),
  );

  const unanswered = Math.max(
    0,
    total - correct - incorrect,
  );

  const accuracy = total > 0
    ? Math.round(correct / total * 100)
    : 0;

  const message =
    accuracy === 100
      ? t.trainingPerfect
      : accuracy >= 80
        ? t.trainingGreat
        : accuracy >= 60
          ? t.trainingGood
          : accuracy > 0
            ? t.trainingProgress
            : t.trainingZero;

  return (
    <section className="qa-final-result qa-training-summary rounded-3xl border border-cyan-400/30 bg-[#070B18]/95 text-center backdrop-blur-xl">

      <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">
        {t.trainingSummary}
      </p>

      <h1 className="break-words font-black text-white min-[160rem]:!text-[64px]">
        {t.trainingFinished}
      </h1>

      <p className="break-words text-sm text-slate-300">
        {player?.nickname}
      </p>

      <div className="mx-auto my-3 flex w-full max-w-[140px] min-[160rem]:!max-w-[340px] flex-col items-center justify-center">

        <svg
          viewBox="0 0 140 140"
          className="w-full min-[160rem]:!max-h-[340px]"
          role="img"
          aria-label={`${t.trainingAccuracy}: ${accuracy}%`}
        >
          <circle
            cx="70"
            cy="70"
            r="58"
            fill="none"
            stroke="#263047"
            strokeWidth="9"
          />

          <circle
            cx="70"
            cy="70"
            r="58"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={`${accuracy / 100 * 364.42} 364.42`}
            transform="rotate(-90 70 70)"
          />

          <text
            x="70"
            y="82"
            textAnchor="middle"
            fill="white"
            fontSize="32"
            fontWeight="900"
          >
            {accuracy}%
          </text>
        </svg>

        <span className="text-xs font-bold text-slate-300 min-[160rem]:!text-[30px]">
          {t.trainingAccuracy}
        </span>

      </div>

      <div className="text-2xl font-black text-amber-300 sm:text-4xl min-[160rem]:!text-[76px]">
        {player?.score ?? 0} {t.points}
      </div>

      <p className="break-words font-bold text-cyan-200">
        {message}
      </p>

      <div className="qa-training-stats mt-3 grid min-w-0 gap-2">

        <div className="min-w-0 rounded-xl bg-green-500/10 p-3">
          <div className="text-2xl font-black text-green-300 min-[160rem]:!text-[56px]">
            {correct}
          </div>
          <div className="break-words text-xs text-slate-300 min-[160rem]:!text-[30px]">
            {t.trainingCorrect}
          </div>
        </div>

        <div className="min-w-0 rounded-xl bg-red-500/10 p-3">
          <div className="text-2xl font-black text-red-300 min-[160rem]:!text-[56px]">
            {incorrect}
          </div>
          <div className="break-words text-xs text-slate-300 min-[160rem]:!text-[30px]">
            {t.trainingIncorrect}
          </div>
        </div>

        <div className="min-w-0 rounded-xl bg-slate-500/10 p-3">
          <div className="text-2xl font-black text-slate-200 min-[160rem]:!text-[56px]">
            {unanswered}
          </div>
          <div className="break-words text-xs text-slate-300 min-[160rem]:!text-[30px]">
            {t.trainingUnanswered}
          </div>
        </div>

      </div>

    </section>
  );
}
