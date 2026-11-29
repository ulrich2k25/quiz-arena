export interface GameAttempt {
  roomId: string;
  gameQuestionId: string;
  playerId: string;

  buzzedAt: number;
  reactionTimeMs: number;

  answeredAt: number | null;
  answerTimeMs: number | null;

  selectedOptionId: string | null;
  isCorrect: boolean | null;

  points: number;
}
