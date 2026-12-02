export type Language = 'fr' | 'en' | 'de';

export type GameMode =
  | 'LOCAL'
  | 'ONLINE'
  | 'SOLO_TRAINING'
  | 'SOLO_BATTLE'
  | 'HYBRID';

export type PlayerType = 'HUMAN' | 'BOT';

export type BotProfileId =
  | 'nova'
  | 'echo'
  | 'atlas'
  | 'orion'
  | 'phoenix'
  | 'viper'
  | 'titan'
  | 'omega';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type DifficultySelection = Difficulty | 'MIXED';

export type GameStatus =
  | 'WAITING'
  | 'IN_PROGRESS'
  | 'FINISHED'
  | 'CANCELLED';

export type ParticipantRole = 'HOST' | 'PLAYER';

export interface CreateRoomInput {
  mode: GameMode;
  language: Language;
  maxPlayers: number;
  botCount?: number;
  botProfileIds?: BotProfileId[];
  questionCount: number;
  buzzTimeSeconds: number;
  answerTimeSeconds: number;
  difficulty: DifficultySelection;
}

export type RoomConfigurationInput = CreateRoomInput & {
  categoryIds: string[];
  botCount: number;
  botProfileIds: BotProfileId[];
};

export interface RoomSettings {
  code: string;
  mode: GameMode;
  status: GameStatus;
  language: Language;
  maxPlayers: number;
  botCount: number;
  botProfileIds: BotProfileId[];
  questionCount: number;
  buzzTimeSeconds: number;
  answerTimeSeconds: number;
  difficulty: Difficulty | null;
}

export interface CreateRoomResponse extends RoomSettings {
  id: string;
  hostToken: string;
  createdAt: string;
}

export interface RoomDetails extends RoomSettings {
  createdAt: string;
  _count: {
    players: number;
  };
}

export interface JoinRoomInput {
  avatar?: 'male' | 'female';
  code: string;
  nickname: string;
}

export interface PlayerSummary {
  id: string;
  nickname: string;
  color: string | null;
  score: number;
}

export interface Player extends PlayerSummary {
  avatar: string | null;
  type: PlayerType;
  botProfileId: BotProfileId | null;
  isConnected: boolean;
}

export interface JoinRoomResponse {
  roomCode: string;
  player: PlayerSummary;
  sessionToken: string;
}

export interface LobbyState extends RoomSettings {
  categories?: { categoryId: string }[];
  players: Player[];
  serverTime: number;
}

export interface GameSession {
  roomCode: string;
  role: ParticipantRole;
  token: string;
  playerId?: string;
}

export interface HostParticipant {
  role: 'HOST';
  roomId: string;
  roomCode: string;
}

export interface PlayerParticipant {
  role: 'PLAYER';
  roomId: string;
  roomCode: string;
  playerId: string;
  nickname: string;
  color: string | null;
  score: number;
}

export interface GameConnectedEvent {
  participant: HostParticipant | PlayerParticipant;
  serverTime: number;
}


export type GamePhase =
  | 'LOBBY'
  | 'COUNTDOWN'
  | 'BUZZ_OPEN'
  | 'ANSWERING'
  | 'ROUND_RESULT'
  | 'FINISHED';

export interface GameAnswerOption {
  id: string;
  text: string;
}

export interface PublicGameQuestion {
  id: string;
  text: string;
  category: string;
  difficulty: Difficulty;
  options: GameAnswerOption[];
}

export interface LeaderboardPlayer {
  playerId: string;
  nickname: string;
  color: string | null;
  avatar: string | null;
  type: PlayerType;
  botProfileId: BotProfileId | null;
  rank: number;
  score: number;
  correctAnswers: number;
  incorrectAnswers: number;
  accuracy: number;
  averageReactionTimeMs: number | null;
  isConnected: boolean;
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

export interface PublicGameState {
  matchId: string;

  regularQuestionCount: number;

  tieBreak: {
    roundNumber: number;
    eligiblePlayerIds: string[];
  } | null;

  isPaused: boolean;
  pausedRemainingMs: number | null;
  resumeAt: number | null;

  roomCode: string;
  mode: GameMode;
  phase: GamePhase;
  version: number;

  questionNumber: number | null;
  totalQuestions: number;

  serverTime: number;
  phaseStartedAt: number | null;
  phaseEndsAt: number | null;

  buzzTimeSeconds: number;
  answerTimeSeconds: number;

  activePlayerId: string | null;
  attemptedPlayerIds: string[];

  question: PublicGameQuestion | null;

  leaderboard: LeaderboardPlayer[];
  roundResult: RoundResult | null;
  winners: LeaderboardPlayer[];

  startedAt: number | null;
  finishedAt: number | null;
}

export interface GameBuzzEvent {
  accepted: true;
  roomCode: string;
  gameQuestionId: string;
  playerId: string;
  nickname: string;
  color: string | null;
  reactionTimeMs: number;
  buzzedAt: number;
  answerDeadline: number;
  version: number;
}

export interface GameAnswerEvent {
  accepted: true;
  roomCode: string;
  gameQuestionId: string;
  playerId: string;
  nickname: string;
  selectedOptionId: string | null;
  isCorrect: boolean;
  points: number;
  score: number;
  answerTimeMs: number;
  answeredAt: number;
  phase: GamePhase;
  version: number;
}

export interface GamePhaseChangedEvent {
  roomCode: string;
  previousPhase: GamePhase;
  phase: GamePhase;
  version: number;
  phaseEndsAt: number | null;
}

export type GameCommandResponse<T> =
  | { success: true; result: T }
  | { success: false; error: string };

export type GameStartResponse =
  | { success: true; state: PublicGameState }
  | { success: false; error: string };
