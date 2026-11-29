'use client';

import type {} from '@react-three/fiber';

import { RoundedBox, Text } from '@react-three/drei';

import { useReducedMotion } from 'motion/react';

import {
  PlayerAvatar,
} from './player-avatar';

import type {
  LeaderboardPlayer,
} from '@/lib/types';

interface StudioVictoryPodiumProps {
  leaderboard: LeaderboardPlayer[];
  pointsLabel?: string;
}

const medals = {
  1: '#FBBF24',
  2: '#CBD5E1',
  3: '#CD7F32',
} as const;

export function StudioVictoryPodium({
  leaderboard,
  pointsLabel = 'PTS',
}: StudioVictoryPodiumProps) {
  const reducedMotion = useReducedMotion();

  const finalists = [...leaderboard]
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 3);

  const positions = [0, -3.5, 3.5];

  return (
    <group position={[0, 0.35, -1.5]}>

      {finalists.map((player, index) => {
        const rank = Math.min(
          3,
          Math.max(1, player.rank),
        ) as 1 | 2 | 3;

        const color = medals[rank];

        const height =
          rank === 1
            ? 1.5
            : rank === 2
              ? 1.05
              : 0.7;

        const x = finalists.length === 2
          ? index === 0 ? 1.7 : -1.7
          : positions[index];

        return (
          <group
            key={player.playerId}
            position={[x, 0, 0]}
          >
            <RoundedBox
              args={[3.1, height, 2.6]}
              radius={0.12}
              smoothness={4}
              position={[0, height / 2, 0]}
            >
              <meshStandardMaterial
                color="#172033"
                metalness={0.7}
                roughness={0.32}
              />
            </RoundedBox>

            <mesh
              position={[0, height - 0.04, 0]}
            >
              <boxGeometry
                args={[3.12, 0.08, 2.62]}
              />

              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={1.5}
                metalness={0.6}
              />
            </mesh>

            <Text
              position={[
                0,
                height * 0.68,
                1.32,
              ]}
              fontSize={0.42}
              color={color}
              anchorX="center"
              anchorY="middle"
            >
              {String(player.rank)}
            </Text>

            <Text
              position={[
                0,
                height * 0.25,
                1.32,
              ]}
              fontSize={0.19}
              color="#FFFFFF"
              anchorX="center"
              anchorY="middle"
            >
              {`${player.score} ${pointsLabel}`}
            </Text>

            <PlayerAvatar
              color={player.color ?? color}
              position={[0, height, 0]}
              rotation={0}
              isBot={player.type === 'BOT'}
              avatar={player.avatar}
              state={
                player.rank === 1
                  ? 'CELEBRATING'
                  : 'IDLE'
              }
              reducedMotion={
                Boolean(reducedMotion)
              }
            />

            <Text
              position={[
                0,
                height + 2.45,
                0,
              ]}
              fontSize={0.32}
              maxWidth={3}
              textAlign="center"
              color={color}
              anchorX="center"
              anchorY="middle"
            >
              {player.nickname.toUpperCase()}
            </Text>

          </group>
        );
      })}

    </group>
  );
}
