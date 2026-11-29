'use client';

import { motion, useReducedMotion } from 'motion/react';

import {
  CheckCircle2,
  XCircle,
  Lock,
} from 'lucide-react';

import type {
  GameAnswerOption,
} from '@/lib/types';

interface GameAnswerGridProps {
  options: GameAnswerOption[];
  canAnswer: boolean;
  selectedOptionId?: string | null;
  correctOptionId?: string | null;
  incorrectOptionIds?: string[];
  pending?: boolean;
  onAnswer: (optionId: string) => void;
}

const letters = ['A', 'B', 'C', 'D'];

export function GameAnswerGrid({
  options,
  canAnswer,
  selectedOptionId = null,
  correctOptionId = null,
  incorrectOptionIds = [],
  pending = false,
  onAnswer,
}: GameAnswerGridProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="qa-answer-grid grid w-full min-w-0">
      {options.map((option, index) => {
        const correct =
          correctOptionId === option.id;

        const incorrect =
          !correct &&
          (
            incorrectOptionIds.includes(option.id) ||
            (
              correctOptionId !== null &&
              selectedOptionId === option.id
            )
          );

        const selected =
          selectedOptionId === option.id;

        const enabled =
          canAnswer &&
          !pending &&
          correctOptionId === null &&
          !incorrect;

        const appearance = correct
          ? 'border-green-400 bg-green-500/15 text-green-300'
          : incorrect
            ? 'border-red-400/70 bg-red-500/10 text-red-300'
            : selected
              ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
              : enabled
                ? 'border-violet-400/40 bg-[#141B30] text-white hover:border-cyan-400 hover:bg-cyan-400/10'
                : 'border-white/10 bg-[#11172B] text-slate-300';

        return (
          <motion.button
            key={option.id}
            type="button"
            disabled={!enabled}
            aria-pressed={selected}
            onClick={() => {
              if (enabled) {
                onAnswer(option.id);
              }
            }}
            whileHover={
              enabled && !reducedMotion
                ? { scale: 1.015 }
                : undefined
            }
            whileTap={
              enabled && !reducedMotion
                ? { scale: 0.97 }
                : undefined
            }
            className={`qa-answer relative flex w-full min-w-0 items-center rounded-xl border text-left transition-colors ${appearance} ${
              enabled
                ? 'cursor-pointer'
                : 'cursor-default'
            }`}
          >
            <span className="qa-answer-letter flex shrink-0 items-center justify-center rounded-lg border border-current/20 bg-white/5 font-black">
              {letters[index]}
            </span>

            <span className="qa-answer-text min-w-0 flex-1 font-bold">
              {option.text}
            </span>

            {correct ? (
              <CheckCircle2 className="h-7 w-7 shrink-0 text-green-400" />
            ) : incorrect ? (
              <XCircle className="h-7 w-7 shrink-0 text-red-400" />
            ) : !enabled && !selected ? (
              <Lock className="h-4 w-4 shrink-0 text-slate-600" />
            ) : null}
          </motion.button>
        );
      })}
    </div>
  );
}
