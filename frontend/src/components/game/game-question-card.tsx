'use client';

import { motion, useReducedMotion } from 'motion/react';
import { Brain, Layers } from 'lucide-react';

import type {
  PublicGameQuestion,
} from '@/lib/types';

interface GameQuestionCardProps {
  question: PublicGameQuestion;
  questionNumber: number;
  totalQuestions: number;
  difficultyLabel: string;
  questionLabel: string;
}

const difficultyColors = {
  EASY: '#22C55E',
  MEDIUM: '#FBBF24',
  HARD: '#EF4444',
};

export function GameQuestionCard({
  question,
  questionNumber,
  totalQuestions,
  difficultyLabel,
  questionLabel,
}: GameQuestionCardProps) {
  const reducedMotion = useReducedMotion();
  const color = difficultyColors[question.difficulty];

  return (
    <motion.section
      key={question.id}
      initial={reducedMotion
        ? false
        : { opacity: 0, y: 20, scale: 0.98 }
      }
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.35,
      }}
      className="qa-question relative w-full min-w-0 overflow-hidden rounded-3xl border border-violet-500/30 bg-[#11172B] shadow-2xl"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.17),transparent_70%)]"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2">

        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-300 sm:text-sm">
          <Layers className="h-4 w-4" />

          {questionLabel} {questionNumber} / {totalQuestions}
        </div>

        <div
          className="rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider"
          style={{
            color,
            borderColor: `${color}50`,
            backgroundColor: `${color}12`,
          }}
        >
          {difficultyLabel}
        </div>
      </div>

      <div className="qa-question-content relative flex min-w-0 flex-col items-center justify-center text-center">

        <div className="flex max-w-full items-center gap-2 break-words text-xs font-bold uppercase text-cyan-300">
          <Brain className="h-5 w-5" />

          {question.category}
        </div>

        <h2 className="qa-question-text w-full max-w-5xl font-black leading-tight text-white">
          {question.text}
        </h2>
      </div>

      <div className="h-1 w-full bg-slate-800">
        <motion.div
          initial={false}
          animate={{
            width: `${Math.min(
              100,
              questionNumber /
                Math.max(totalQuestions, 1) * 100,
            )}%`,
          }}
          transition={{
            duration: reducedMotion ? 0 : 0.4,
          }}
          className="h-full bg-linear-to-r from-violet-600 to-cyan-400"
        />
      </div>
    </motion.section>
  );
}
