export type GamePhase =
  | 'LOBBY'
  | 'COUNTDOWN'
  | 'BUZZ_OPEN'
  | 'ANSWERING'
  | 'ROUND_RESULT'
  | 'FINISHED';

export type GameDifficulty =
  | 'EASY'
  | 'MEDIUM'
  | 'HARD';

export type GameMode =
  | 'LOCAL'
  | 'ONLINE'
  | 'SOLO_TRAINING'
  | 'SOLO_BATTLE'
  | 'HYBRID';

export type GamePlayerType =
  | 'HUMAN'
  | 'BOT';

export interface GamePlayer {
  id: string;
  nickname: string;
  color: string | null;
  avatar: string | null;
  type: GamePlayerType;
  botProfileId: string | null;
  score: number;
  isConnected: boolean;
  correctAnswers: number;
  incorrectAnswers: number;
  totalReactionTimeMs: number;
  buzzCount: number;
}

export interface GameAnswerOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface ActiveGameQuestion {
  id: string;
  gameQuestionId: string;
  text: string;
  explanation: string | null;
  category: string;
  categorySlug: string;
  difficulty: GameDifficulty;
  options: GameAnswerOption[];
}

export interface RoundResult {
  playerId: string | null;
  correctOptionId: string;
  selectedOptionId: string | null;
  isCorrect: boolean | null;
  points: number;
  explanation: string | null;
  reason:
    | 'CORRECT_ANSWER'
    | 'ALL_PLAYERS_FAILED'
    | 'BUZZ_TIMEOUT';
}

export interface GamePauseState {
  pausedAt: number;
  remainingMs: number;
  originalPhaseStartedAt: number | null;
  originalBuzzOpenedAt: number | null;
  resumeAt: number | null;
}

export interface TieBreakState {
  eligiblePlayerIds: string[];
  roundNumber: number;
}

export interface ReserveQuestion {
  id: string;
  text: string;
  explanation: string | null;
  category: string;
  categorySlug: string;
  difficulty: GameDifficulty;
  options: GameAnswerOption[];
}

export interface RuntimeGameState {
  regularQuestionCount?: number;
  reserveQuestions?: ReserveQuestion[];
  tieBreak?: TieBreakState | null;

  pause?: GamePauseState | null;
  roomId: string;
  matchId: string;
  roomCode: string;
  mode: GameMode;

  phase: GamePhase;

  questions: ActiveGameQuestion[];
  currentQuestionIndex: number;

  players: GamePlayer[];

  buzzTimeSeconds: number;
  answerTimeSeconds: number;

  phaseStartedAt: number | null;
  phaseEndsAt: number | null;
  buzzOpenedAt: number | null;

  activePlayerId: string | null;
  attemptedPlayerIds: string[];

  roundResult: RoundResult | null;

  startedAt: number | null;
  finishedAt: number | null;

  version: number;
}
