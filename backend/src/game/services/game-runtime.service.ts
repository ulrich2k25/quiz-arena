import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import type {
  RuntimeGameState,
} from '../types/game-state.js';

@Injectable()
export class GameRuntimeService {
  private readonly games = new Map<
    string,
    RuntimeGameState
  >();

  has(roomId: string): boolean {
    return this.games.has(roomId);
  }

  create(state: RuntimeGameState): void {
    if (this.games.has(state.roomId)) {
      throw new ConflictException(
        'GAME_ALREADY_EXISTS',
      );
    }

    this.games.set(state.roomId, state);
  }

  get(roomId: string): RuntimeGameState {
    const state = this.games.get(roomId);

    if (!state) {
      throw new NotFoundException(
        'GAME_NOT_FOUND',
      );
    }

    return state;
  }

  find(roomId: string): RuntimeGameState | null {
    return this.games.get(roomId) ?? null;
  }

  incrementVersion(roomId: string): number {
    const state = this.get(roomId);

    state.version++;

    return state.version;
  }

  remove(roomId: string): boolean {
    return this.games.delete(roomId);
  }

  getExpiredFinishedRoomIds(
    maximumAgeMs: number,
  ): string[] {
    const cutoff = Date.now() - maximumAgeMs;

    return [...this.games.values()]
      .filter(state =>
        state.phase === 'FINISHED' &&
        state.finishedAt !== null &&
        state.finishedAt <= cutoff &&
        !state.players.some(
          player =>
            player.type === 'HUMAN' &&
            player.isConnected,
        ),
      )
      .map(state => state.roomId);
  }

  getAllGames(): RuntimeGameState[] {
    return [...this.games.values()];
  }

  getActiveGameCount(): number {
    return [...this.games.values()].filter(
      state => state.phase !== 'FINISHED',
    ).length;
  }

  getStoredGameCount(): number {
    return this.games.size;
  }
}
