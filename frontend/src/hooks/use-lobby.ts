'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import type { Socket } from 'socket.io-client';

import { createGameSocket } from '@/lib/socket';

import type {
  GameConnectedEvent,
  GameSession,
  LobbyState,
  PublicGameState,
  GameBuzzEvent,
  GameAnswerEvent,
  GamePhaseChangedEvent,
  GameStartResponse,
  GameCommandResponse,
  RoomConfigurationInput,
} from '@/lib/types';

export type LobbyConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

export function useLobby(
  session: GameSession | null,
) {
  const socketRef = useRef<Socket | null>(null);

  const [lobby, setLobby] =
    useState<LobbyState | null>(null);

  const [game, setGame] =
    useState<PublicGameState | null>(null);

  const [participant, setParticipant] =
    useState<GameConnectedEvent['participant'] | null>(
      null,
    );

  const [status, setStatus] =
    useState<LobbyConnectionStatus>('disconnected');

  const [error, setError] =
    useState<string | null>(null);

  const [lastBuzz, setLastBuzz] =
    useState<GameBuzzEvent | null>(null);

  const [lastAnswer, setLastAnswer] =
    useState<GameAnswerEvent | null>(null);

  const [lastPhaseChange, setLastPhaseChange] =
    useState<GamePhaseChangedEvent | null>(null);

  const [serverOffset, setServerOffset] =
    useState(0);

  useEffect(() => {
    setLobby(null);
    setGame(null);
    setParticipant(null);
    setLastBuzz(null);
    setLastAnswer(null);
    setLastPhaseChange(null);
    setServerOffset(0);
    setError(null);

    if (!session) {
      setStatus('disconnected');
      return;
    }

    const socket = createGameSocket(session);

    socketRef.current = socket;

    setStatus('connecting');

    const synchronizeClock = (
      serverTime: number,
    ) => {
      setServerOffset(serverTime - Date.now());
    };

    const handleGameState = (
      state: PublicGameState,
    ) => {
      synchronizeClock(state.serverTime);

      setGame(previous => {
        if (
          previous &&
          previous.roomCode === state.roomCode &&
          previous.matchId === state.matchId &&
          previous.version > state.version
        ) {
          return previous;
        }

        return state;
      });
    };

    socket.on('connect', () => {
      setStatus('connecting');
      setError(null);
    });

    socket.on(
      'game:connected',
      (event: GameConnectedEvent) => {
        setParticipant(event.participant);
        synchronizeClock(event.serverTime);
        setStatus('connected');
        setError(null);
      },
    );

    socket.on('disconnect', () => {
      setStatus('reconnecting');
    });

    socket.on('connect_error', (err: Error) => {
      setStatus('error');
      setError(err.message);
    });

    socket.on(
      'lobby:state',
      (state: LobbyState) => {
        setLobby(state);
        synchronizeClock(state.serverTime);

        if (state.status === 'CANCELLED') {
          setGame(null);
          setLastBuzz(null);
          setLastAnswer(null);
          setLastPhaseChange(null);
        }
      },
    );

    socket.on('game:cancelled', () => {
      setLobby(previous =>
        previous
          ? { ...previous, status: 'CANCELLED' }
          : previous,
      );

      setGame(null);
      setLastBuzz(null);
      setLastAnswer(null);
      setLastPhaseChange(null);
    });

    socket.on('game:state', handleGameState);

    socket.on(
      'game:buzz-accepted',
      (event: GameBuzzEvent) => {
        setLastBuzz(event);
      },
    );

    socket.on(
      'game:answer-result',
      (event: GameAnswerEvent) => {
        setLastAnswer(event);
      },
    );

    socket.on(
      'game:phase-changed',
      (event: GamePhaseChangedEvent) => {
        setLastPhaseChange(event);
      },
    );

    socket.on(
      'game:finished',
      handleGameState,
    );

    socket.connect();

    return () => {
      socket.removeAllListeners();
      socket.disconnect();

      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [
    session?.roomCode,
    session?.role,
    session?.token,
    session?.playerId,
  ]);

  const sendCommand = useCallback(
    async <T,>(
      event: string,
      payload: object,
      timeoutMs = 5000,
    ): Promise<T> => {
      const socket = socketRef.current;

      if (!socket?.connected) {
        throw new Error('NOT_CONNECTED');
      }

      return new Promise<T>((resolve, reject) => {
        socket.timeout(timeoutMs).emit(
          event,
          payload,
          (err: Error | null, response: T) => {
            if (err) {
              reject(
                new Error('COMMAND_TIMEOUT'),
              );
              return;
            }

            resolve(response);
          },
        );
      });
    },
    [],
  );

  const startGame = useCallback(
    () => sendCommand<GameStartResponse>(
      'game:start',
      {},
      60000,
    ),
    [sendCommand],
  );

  const pauseGame = useCallback(
    () => sendCommand<GameStartResponse>(
      'game:pause',
      {},
    ),
    [sendCommand],
  );

  const resumeGame = useCallback(
    () => sendCommand<GameStartResponse>(
      'game:resume',
      {},
    ),
    [sendCommand],
  );

  const replayGame = useCallback(
    () => sendCommand<GameStartResponse>(
      'game:replay',
      {},
      60000,
    ),
    [sendCommand],
  );

  const reconfigureGame = useCallback(
    (configuration: RoomConfigurationInput) => sendCommand<GameStartResponse>(
      'game:reconfigure',
      configuration,
      60000,
    ),
    [sendCommand],
  );

  const buzz = useCallback(
    (gameQuestionId: string) =>
      sendCommand<
        GameCommandResponse<GameBuzzEvent>
      >(
        'game:buzz',
        { gameQuestionId },
      ),
    [sendCommand],
  );

  const answer = useCallback(
    (
      gameQuestionId: string,
      optionId: string,
    ) =>
      sendCommand<
        GameCommandResponse<GameAnswerEvent>
      >(
        'game:answer',
        {
          gameQuestionId,
          optionId,
        },
      ),
    [sendCommand],
  );

  return {
    lobby,
    game,
    participant,
    status,
    error,

    connected: status === 'connected',

    lastBuzz,
    lastAnswer,
    lastPhaseChange,
    serverOffset,

    startGame,
    replayGame,
    reconfigureGame,
    pauseGame,
    resumeGame,
    buzz,
    answer,
  };
}
