'use client';

import {
  motion,
  useReducedMotion,
} from 'motion/react';

import {
  Zap,
  Lock,
  Check,
  LoaderCircle,
} from 'lucide-react';

export type BuzzerStatus =
  | 'READY'
  | 'LOCKED'
  | 'PENDING'
  | 'ACCEPTED'
  | 'ELIMINATED';

interface GameBuzzerProps {
  status: BuzzerStatus;
  label: string;
  description?: string;
  onBuzz: () => void;
}

const appearances = {
  READY: {
    color: '#22D3EE',
    glow: 'rgba(34,211,238,0.45)',
    icon: Zap,
  },
  LOCKED: {
    color: '#64748B',
    glow: 'rgba(100,116,139,0.10)',
    icon: Lock,
  },
  PENDING: {
    color: '#FBBF24',
    glow: 'rgba(251,191,36,0.25)',
    icon: LoaderCircle,
  },
  ACCEPTED: {
    color: '#22C55E',
    glow: 'rgba(34,197,94,0.45)',
    icon: Check,
  },
  ELIMINATED: {
    color: '#EF4444',
    glow: 'rgba(239,68,68,0.15)',
    icon: Lock,
  },
};

export function GameBuzzer({
  status,
  label,
  description,
  onBuzz,
}: GameBuzzerProps) {
  const reducedMotion = useReducedMotion();

  const appearance = appearances[status];

  const Icon = appearance.icon;

  const enabled = status === 'READY';

  const animated = enabled && !reducedMotion;

  const handleBuzz = () => {
    if (!enabled) return;

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(35);
    }

    onBuzz();
  };

  return (
    <div className="qa-buzzer flex w-full min-w-0 flex-col items-center justify-center gap-2">

      <div className="qa-buzzer-ring relative flex aspect-square items-center justify-center">

        {/* Ambient light */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, ${appearance.glow}, transparent 70%)`,
          }}
        />

        {/* Outer energy rings */}

        {[0, 1, 2].map(index => (
          <motion.div
            key={index}
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full border"
            style={{
              inset: `${index * 7 + 2}%`,
              borderColor: appearance.color,
            }}
            animate={
              animated
                ? {
                    opacity: [0.1, 0.55, 0.1],
                    scale: [1, 1.04, 1],
                  }
                : {
                    opacity: 0.12,
                    scale: 1,
                  }
            }
            transition={
              animated
                ? {
                    duration: 2.4,
                    repeat: Infinity,
                    delay: index * 0.25,
                  }
                : { duration: 0 }
            }
          />
        ))}

        {/* Electronic base */}

        <div
          aria-hidden="true"
          className="absolute inset-[16%] rounded-full border-4 border-slate-700 bg-[#080D19]"
          style={{
            boxShadow:
              '0 16px 0 #03050C, 0 24px 40px rgba(0,0,0,0.65)',
          }}
        />

        {/* Main interactive button */}

        <motion.button
          type="button"
          disabled={!enabled}
          onClick={handleBuzz}
          aria-label={label}
          whileHover={
            animated
              ? { scale: 1.025 }
              : undefined
          }
          whileTap={
            enabled && !reducedMotion
              ? { scale: 0.94, y: 6 }
              : undefined
          }
          className={`relative z-10 flex aspect-square w-[60%] touch-manipulation select-none flex-col items-center justify-center gap-3 overflow-hidden rounded-full border-4 outline-none transition-colors focus-visible:ring-4 focus-visible:ring-white ${
            enabled
              ? 'cursor-pointer'
              : 'cursor-default'
          }`}
          style={{
            color: appearance.color,
            borderColor: appearance.color,
            background: `radial-gradient(circle at 40% 20%, ${appearance.color}25, #141A30 50%, #080D19 100%)`,
            boxShadow: `0 0 36px ${appearance.glow}, inset 0 0 25px ${appearance.glow}, 0 9px 0 #050914`,
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[15%] top-[8%] h-[25%] rounded-full bg-linear-to-b from-white/15 to-transparent"
          />

          <Icon
            aria-hidden="true"
            className={`qa-buzzer-icon ${
              status === 'PENDING' && !reducedMotion
                ? 'animate-spin'
                : ''
            }`}
          />

          <span className="qa-buzzer-label max-w-[90%] text-center font-black uppercase">
            {label}
          </span>
        </motion.button>
      </div>

      {description && (
        <p
          role="status"
          className="max-w-sm break-words text-center text-xs font-semibold text-slate-400"
        >
          {description}
        </p>
      )}
    </div>
  );
}
