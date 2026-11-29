'use client';

import {
  motion,
  useReducedMotion,
} from 'motion/react';

import type { GamePhase } from '@/lib/types';

interface ArenaStageBackgroundProps {
  phase: GamePhase;
  activePlayerColor?: string | null;
  result?: 'correct' | 'incorrect' | null;
}

export function ArenaStageBackground({
  phase,
  activePlayerColor,
  result = null,
}: ArenaStageBackgroundProps) {
  const reducedMotion = useReducedMotion();

  const primaryColor =
    phase === 'FINISHED'
      ? '#FBBF24'
      : result === 'correct'
        ? '#22C55E'
        : result === 'incorrect'
          ? '#EF4444'
          : phase === 'ANSWERING'
            ? activePlayerColor ?? '#A78BFA'
            : phase === 'BUZZ_OPEN'
              ? '#22D3EE'
              : '#7C3AED';

  const secondaryColor =
    phase === 'FINISHED'
      ? '#A78BFA'
      : '#312E81';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#070B18]"
    >
      {/* Ambient stage lighting */}

      <motion.div
        initial={false}
        animate={{
          background: `radial-gradient(ellipse at 50% 10%, ${primaryColor}35, transparent 65%)`,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.8,
        }}
        className="absolute inset-0"
      />

      {/* Ceiling structure */}

      <div className="absolute inset-x-0 top-0 h-[35%]">

        {Array.from({ length: 7 }).map((_, index) => (
          <div
            key={index}
            className="absolute inset-x-0 rounded-[50%] border border-violet-400/10"
            style={{
              top: `${index * 8 - 35}%`,
              height: '65%',
            }}
          />
        ))}

      </div>

      {/* Dynamic spotlights */}

      {Array.from({ length: 6 }).map((_, index) => (
        <motion.div
          key={index}
          initial={false}
          animate={{
            rotate: reducedMotion
              ? (index - 2.5) * 13
              : [
                  (index - 2.5) * 13,
                  (index - 2.5) * 13 + 7,
                  (index - 2.5) * 13,
                ],
            opacity: phase === 'ANSWERING'
              ? 0.12
              : 0.25,
          }}
          transition={{
            rotate: reducedMotion
              ? { duration: 0 }
              : {
                  duration: 8 + index,
                  repeat: Infinity,
                  ease: 'easeInOut',
                },
            opacity: {
              duration: reducedMotion ? 0 : 0.5,
            },
          }}
          className="absolute top-0 h-[80%] w-[35%] origin-top"
          style={{
            left: `${index * 18 - 12}%`,
            background: `linear-gradient(to bottom, ${primaryColor}70, transparent)`,
            clipPath:
              'polygon(48% 0, 52% 0, 100% 100%, 0 100%)',
          }}
        />
      ))}

      {/* Side LED panels */}

      {['left', 'right'].map(side => (
        <div
          key={side}
          className="absolute top-[15%] hidden h-[65%] w-[12%] flex-col justify-evenly lg:flex"
          style={{
            [side]: 0,
          }}
        >
          {Array.from({ length: 8 }).map((_, index) => (
            <motion.div
              key={index}
              initial={false}
              animate={{
                backgroundColor: primaryColor,
                boxShadow: `0 0 18px ${primaryColor}`,
                opacity: index % 2 === 0 ? 0.4 : 0.15,
              }}
              transition={{
                duration: reducedMotion ? 0 : 0.7,
              }}
              className="h-[2px] w-full"
            />
          ))}
        </div>
      ))}

      {/* Perspective floor */}

      <div
        className="absolute inset-x-[-50%] bottom-[-25%] h-[65%] opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(${primaryColor}50 1px, transparent 1px),
            linear-gradient(90deg, ${primaryColor}50 1px, transparent 1px)
          `,
          backgroundSize: '70px 70px',
          transform: 'perspective(380px) rotateX(55deg)',
          transformOrigin: 'center bottom',
          maskImage:
            'linear-gradient(to top, black, transparent)',
        }}
      />

      {/* Circular arena platform */}

      <motion.div
        initial={false}
        animate={{
          borderColor: `${primaryColor}55`,
          boxShadow: `0 0 60px ${primaryColor}20, inset 0 0 60px ${secondaryColor}20`,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.8,
        }}
        className="absolute bottom-[-12%] left-1/2 h-[40%] w-[115%] -translate-x-1/2 rounded-[50%] border-2 bg-[#101329]/60"
      />

      {/* Floor rings */}

      {[0, 1, 2].map(index => (
        <div
          key={index}
          className="absolute left-1/2 -translate-x-1/2 rounded-[50%] border"
          style={{
            bottom: `${index * 3 - 10}%`,
            width: `${105 - index * 20}%`,
            height: `${35 - index * 6}%`,
            borderColor: `${primaryColor}25`,
          }}
        />
      ))}

      {/* Vignette */}

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(3,5,12,0.75)_100%)]" />
    </div>
  );
}
