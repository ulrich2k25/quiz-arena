'use client';

import {
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';

import { useEffect } from 'react';

import {
  User,
  Bot,
  Crown,
  Zap,
  WifiOff,
  Sparkles,
  Globe,
  Flame,
  Shield,
  Orbit,
  AudioLines,
} from 'lucide-react';

import type {
  LeaderboardPlayer,
} from '@/lib/types';

interface GamePlayerPodiumProps {
  player: LeaderboardPlayer;
  isActive: boolean;
  isAttempted: boolean;
  isCurrentPlayer?: boolean;
  statusLabel?: string;
  botLabel: string;
  pointsLabel?: string;
}

const avatarIcons = {
  sparkles: Sparkles,
  globe: Globe,
  flame: Flame,
  shield: Shield,
  orbit: Orbit,
  'audio-lines': AudioLines,
  zap: Zap,
  crown: Crown,
};

export function GamePlayerPodium({
  player,
  isActive,
  isAttempted,
  isCurrentPlayer = false,
  statusLabel,
  botLabel,
  pointsLabel = 'PTS',
}: GamePlayerPodiumProps) {
  const reducedMotion = useReducedMotion();

  const color = player.color ?? '#8B5CF6';

  const Avatar =
    player.type === 'BOT'
      ? avatarIcons[
          player.avatar as keyof typeof avatarIcons
        ] ?? Bot
      : User;

  const animatedScore = useSpring(player.score, {
    stiffness: 100,
    damping: 20,
  });

  const displayScore = useTransform(
    animatedScore,
    value => Math.round(value),
  );

  useEffect(() => {
    if (reducedMotion) {
      animatedScore.jump(player.score);
    } else {
      animatedScore.set(player.score);
    }
  }, [
    player.score,
    animatedScore,
    reducedMotion,
  ]);

  return (
    <motion.article
      layout={!reducedMotion}
      initial={false}
      animate={{
        opacity:
          player.isConnected
            ? isAttempted && !isActive
              ? 0.65
              : 1
            : 0.5,

        scale:
          isActive && !reducedMotion
            ? 1.035
            : 1,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.3,
      }}
      className="relative flex min-w-0 flex-col items-center pt-8 sm:pt-12"
    >

      {/* Dynamic spotlight */}

      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: isActive ? 0.75 : 0,
        }}
        className="pointer-events-none absolute -top-5 left-1/2 h-52 w-full -translate-x-1/2"
        style={{
          background: `linear-gradient(to bottom, ${color}70, transparent)`,
          clipPath:
            'polygon(44% 0, 56% 0, 100% 100%, 0 100%)',
        }}
      />

      {/* Avatar */}

      <motion.div
        initial={false}
        animate={{
          boxShadow: isActive
            ? `0 0 45px ${color}80`
            : `0 0 15px ${color}20`,
        }}
        className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-2 bg-[#11172B] sm:h-20 sm:w-20 lg:h-24 lg:w-24"
        style={{
          borderColor: color,
          color,
        }}
      >
        <Avatar
          className="h-7 w-7 sm:h-10 sm:w-10 lg:h-12 lg:w-12"
        />

        {player.rank === 1 && player.score > 0 && (
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-amber-400 p-1 text-black">
            <Crown className="h-4 w-4" />
          </div>
        )}

        {!player.isConnected && (
          <div className="absolute -bottom-1 -right-1 rounded-full bg-red-500 p-1 text-white">
            <WifiOff className="h-3 w-3" />
          </div>
        )}
      </motion.div>

      {/* Player identity */}

      <div className="relative z-10 mt-3 flex w-full min-w-0 flex-col items-center px-2">

        <span
          className="w-full truncate text-center text-sm font-black uppercase tracking-wide sm:text-lg"
          style={{ color }}
          title={player.nickname}
        >
          {player.nickname}
        </span>

        <div className="mt-1 flex min-h-5 items-center justify-center gap-2">

          {player.type === 'BOT' && (
            <span className="rounded-md border border-violet-400/20 bg-violet-500/10 px-2 py-0.5 text-[9px] font-bold text-violet-300">
              {botLabel}
            </span>
          )}

          {isCurrentPlayer && (
            <span
              aria-label="Current player"
              className="h-2 w-2 rounded-full bg-cyan-400"
            />
          )}

          {isActive && (
            <Zap
              className="h-4 w-4"
              style={{ color }}
            />
          )}
        </div>
      </div>

      {/* Electronic desk */}

      <div className="relative z-10 mt-3 w-full">

        <div
          aria-hidden="true"
          className="relative mx-auto h-5 w-[92%] rounded-t-xl border-t-2 sm:h-7"
          style={{
            borderColor: color,
            background:
              `linear-gradient(135deg, ${color}35, #11172B)`,
            boxShadow: isActive
              ? `0 0 24px ${color}60`
              : 'none',
          }}
        />

        <div
          className="relative mx-auto flex min-h-24 w-[85%] flex-col items-center justify-center overflow-hidden rounded-b-xl border-x border-b bg-[#0D1325] px-2 py-4 sm:min-h-32"
          style={{
            borderColor: `${color}50`,
            boxShadow:
              '0 12px 24px rgba(0,0,0,0.45)',
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1"
            style={{
              backgroundColor: color,
              boxShadow: `0 0 15px ${color}`,
            }}
          />

          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 sm:text-xs">
            {pointsLabel}
          </span>

          <motion.span
            className="text-2xl font-black tabular-nums text-amber-300 sm:text-4xl lg:text-5xl"
          >
            {displayScore}
          </motion.span>

          {statusLabel && (
            <span
              className="mt-2 break-words text-center text-[9px] font-bold uppercase sm:text-xs"
              style={{
                color: isActive
                  ? color
                  : '#94A3B8',
              }}
            >
              {statusLabel}
            </span>
          )}
        </div>

        <div
          aria-hidden="true"
          className="mx-auto h-3 w-[95%] rounded-b-xl bg-[#050914]"
          style={{
            borderBottom: `2px solid ${color}40`,
          }}
        />
      </div>

      {/* Floor lighting */}

      <div
        aria-hidden="true"
        className="pointer-events-none h-5 w-full rounded-full blur-lg"
        style={{
          backgroundColor: color,
          opacity: isActive ? 0.6 : 0.15,
        }}
      />
    </motion.article>
  );
}
