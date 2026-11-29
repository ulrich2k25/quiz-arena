'use client';

import { useId } from 'react';
import { motion } from 'motion/react';

import {
  useGameTimer,
} from '@/hooks/use-game-timer';

interface GameTimerProps {
  phaseStartedAt: number | null;
  phaseEndsAt: number | null;
  serverOffset: number;
  label: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizes = {
  sm: 'qa-timer-sm',
  md: 'qa-timer-md',
  lg: 'qa-timer-lg',
};

export function GameTimer({
  phaseStartedAt,
  phaseEndsAt,
  serverOffset,
  label,
  size = 'md',
}: GameTimerProps) {
  const gradientId = useId();

  const {
    remainingSeconds,
    progress,
    isCritical,
    isWarning,
    isExpired,
  } = useGameTimer(
    phaseStartedAt,
    phaseEndsAt,
    serverOffset,
  );

  const color =
    isExpired || isCritical
      ? '#EF4444'
      : isWarning
        ? '#FBBF24'
        : '#22D3EE';

  const radius = 82;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className={`qa-timer relative aspect-square shrink-0 ${sizes[size]}`}
      role="timer"
      aria-label={`${label}: ${remainingSeconds}`}
    >
      <svg
        viewBox="0 0 220 220"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gradientId}>
            <stop
              offset="0%"
              stopColor={color}
              stopOpacity={0.16}
            />
            <stop
              offset="100%"
              stopColor={color}
              stopOpacity={0}
            />
          </radialGradient>
        </defs>

        <circle
          cx="110"
          cy="110"
          r="110"
          fill={`url(#${gradientId})`}
        />

        <circle
          cx="110"
          cy="110"
          r="104"
          fill="none"
          stroke={color}
          strokeOpacity="0.15"
        />

        {Array.from({ length: 60 }).map(
          (_, index) => {
            const angle =
              (index * Math.PI * 2) / 60;

            const outer = 98;
            const inner =
              index % 5 === 0 ? 89 : 94;

            return (
              <line
                key={index}
                x1={110 + Math.sin(angle) * inner}
                y1={110 - Math.cos(angle) * inner}
                x2={110 + Math.sin(angle) * outer}
                y2={110 - Math.cos(angle) * outer}
                stroke={
                  index < progress * 60
                    ? color
                    : '#263047'
                }
                strokeWidth={
                  index % 5 === 0 ? 2 : 1
                }
              />
            );
          },
        )}

        <circle
          cx="110"
          cy="110"
          r={radius}
          fill="#0B1120"
          stroke="#263047"
          strokeWidth="7"
        />

        <circle
          cx="110"
          cy="110"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={
            circumference * (1 - progress)
          }
          transform="rotate(-90 110 110)"
          style={{
            filter: `drop-shadow(0 0 7px ${color})`,
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={false}
          animate={{ color }}
          className="qa-timer-digits font-black tabular-nums"
        >
          {String(remainingSeconds).padStart(2, '0')}
        </motion.span>

        <span className="qa-timer-label max-w-[80%] text-center font-semibold uppercase text-slate-400">
          {label}
        </span>
      </div>
    </div>
  );
}
