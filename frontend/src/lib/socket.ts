import { io, type Socket } from 'socket.io-client';
import { getSocketUrl } from './config';
import type { GameSession } from './types';

export function createGameSocket(
  session: GameSession,
): Socket {
  return io(getSocketUrl(), {
    autoConnect: false,

    transports: ['websocket', 'polling'],

    auth: {
      code: session.roomCode.trim().toUpperCase(),
      token: session.token,
      role: session.role,
    },

    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    randomizationFactor: 0.5,

    timeout: 10000,
  });
}
