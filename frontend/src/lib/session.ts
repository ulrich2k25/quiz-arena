import type {
  GameSession,
  ParticipantRole,
} from './types';

const SESSION_PREFIX = 'quiz-arena:session:';

function normalizeCode(roomCode: string): string {
  return roomCode.trim().toUpperCase();
}

function getSessionKey(
  roomCode: string,
  role?: ParticipantRole,
): string {
  const code = normalizeCode(roomCode);

  return role
    ? `${SESSION_PREFIX}${code}:${role}`
    : `${SESSION_PREFIX}${code}`;
}

function parseSession(
  raw: string | null,
  roomCode: string,
  role?: ParticipantRole,
): GameSession | null {
  if (!raw) return null;

  try {
    const session = JSON.parse(raw) as GameSession;

    if (
      session.roomCode !== normalizeCode(roomCode) ||
      !['HOST', 'PLAYER'].includes(session.role) ||
      (role && session.role !== role) ||
      typeof session.token !== 'string' ||
      !/^[a-f0-9]{64}$/.test(session.token)
    ) {
      return null;
    }

    if (
      session.role === 'PLAYER' &&
      !session.playerId
    ) {
      return null;
    }

    return session;

  } catch {
    return null;
  }
}

export function saveSession(
  session: GameSession,
): void {
  if (typeof window === 'undefined') return;

  const normalized = {
    ...session,
    roomCode: normalizeCode(session.roomCode),
  };

  sessionStorage.setItem(
    getSessionKey(
      normalized.roomCode,
      normalized.role,
    ),
    JSON.stringify(normalized),
  );

  sessionStorage.setItem(
    getSessionKey(normalized.roomCode),
    JSON.stringify(normalized),
  );
}

export function getSession(
  roomCode: string,
  role?: ParticipantRole,
): GameSession | null {
  if (typeof window === 'undefined') return null;

  if (role) {
    const session = parseSession(
      sessionStorage.getItem(
        getSessionKey(roomCode, role),
      ),
      roomCode,
      role,
    );

    if (session) return session;
  }

  return parseSession(
    sessionStorage.getItem(
      getSessionKey(roomCode),
    ),
    roomCode,
    role,
  );
}

export function getRoomSessions(
  roomCode: string,
) {
  return {
    host: getSession(roomCode, 'HOST'),
    player: getSession(roomCode, 'PLAYER'),
  };
}

export function clearSession(
  roomCode: string,
): void {
  if (typeof window === 'undefined') return;

  sessionStorage.removeItem(
    getSessionKey(roomCode),
  );

  sessionStorage.removeItem(
    getSessionKey(roomCode, 'HOST'),
  );

  sessionStorage.removeItem(
    getSessionKey(roomCode, 'PLAYER'),
  );
}
