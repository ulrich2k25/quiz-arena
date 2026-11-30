'use client';

import { useReducedMotion } from 'motion/react';

import { PlayerDesk } from './player-desk';

import {
  PlayerAvatar,
  type AvatarState,
} from './player-avatar';

import {
  getPlayerSlots,
} from '../config/studio-layout';

export interface StudioPlayer {
  id: string;
  nickname: string;
  score: number;
  color: string;
  isBot: boolean;
  avatar?: string | null;
  isConnected?: boolean;
  avatarState?: AvatarState;
}

interface StudioPlayerDesksProps {
  players: StudioPlayer[];
  activePlayerId?: string | null;
  currentPlayerId?: string | null;
  firstPerson?: boolean;
  finalistIds?: string[];
}

export function StudioPlayerDesks({
  players,
  activePlayerId = null,
  currentPlayerId = null,
  firstPerson = false,
  finalistIds,
}: StudioPlayerDesksProps) {
  const reducedMotion = useReducedMotion();

  if (players.length === 0) return null;

  const slots = getPlayerSlots(players.length);

  return (
    <group>

      {players.map((player, index) => {
        const slot = slots[index];

        const isActive =
          player.id === activePlayerId;

        const isCurrentPlayer =
          player.id === currentPlayerId;

        const isFinalist =
          !finalistIds ||
          finalistIds.includes(player.id);

        const color =
          player.isConnected === false || !isFinalist
            ? '#64748B'
            : player.color;

        const deskColor =
          player.isConnected === false || !isFinalist
            ? color
            : player.avatarState === 'CELEBRATING'
              ? '#22C55E'
              : player.avatarState === 'DISAPPOINTED' && isCurrentPlayer
                ? '#EF4444'
                : color;

        const hideAvatar =
          firstPerson && isCurrentPlayer;

        return (
          <group key={player.id}>

            <PlayerDesk
              nickname={player.nickname}
              score={player.score}
              color={deskColor}
              position={slot.deskPosition}
              rotation={slot.rotation}
              isActive={isActive}
            />

            {!hideAvatar && (
              <PlayerAvatar
                color={color}
                position={slot.avatarPosition}
                rotation={slot.rotation}
                isBot={player.isBot}
                avatar={player.avatar}
                state={
                  player.avatarState ??
                  (isActive ? 'ACTIVE' : 'IDLE')
                }
                reducedMotion={
                  Boolean(reducedMotion)
                }
              />
            )}

          </group>
        );
      })}

    </group>
  );
}
