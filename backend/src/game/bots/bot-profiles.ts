export type BotDifficulty =
  | 'BEGINNER'
  | 'INTERMEDIATE'
  | 'EXPERT'
  | 'LEGEND';

export interface BotProfile {
  id: string;
  name: string;
  avatar: string;
  color: string;
  difficulty: BotDifficulty;

  accuracy: number;

  minReactionTimeMs: number;
  maxReactionTimeMs: number;

  minAnswerTimeMs: number;
  maxAnswerTimeMs: number;

  strengths: string[];
}

export const BOT_PROFILES: readonly BotProfile[] = [
  {
    id: 'nova',
    name: 'NOVA',
    avatar: 'sparkles',
    color: '#34D399',
    difficulty: 'BEGINNER',
    accuracy: 0.40,
    minReactionTimeMs: 5000,
    maxReactionTimeMs: 11000,
    minAnswerTimeMs: 3000,
    maxAnswerTimeMs: 7000,
    strengths: ['animals-nature', 'food-cuisine'],
  },
  {
    id: 'echo',
    name: 'ECHO',
    avatar: 'audio-lines',
    color: '#4ADE80',
    difficulty: 'BEGINNER',
    accuracy: 0.45,
    minReactionTimeMs: 5000,
    maxReactionTimeMs: 11000,
    minAnswerTimeMs: 3000,
    maxAnswerTimeMs: 6800,
    strengths: ['music', 'movies-tv'],
  },
  {
    id: 'atlas',
    name: 'ATLAS',
    avatar: 'globe',
    color: '#22D3EE',
    difficulty: 'INTERMEDIATE',
    accuracy: 0.60,
    minReactionTimeMs: 5000,
    maxReactionTimeMs: 11000,
    minAnswerTimeMs: 2800,
    maxAnswerTimeMs: 6500,
    strengths: ['geography', 'society-cultures'],
  },
  {
    id: 'orion',
    name: 'ORION',
    avatar: 'orbit',
    color: '#60A5FA',
    difficulty: 'INTERMEDIATE',
    accuracy: 0.65,
    minReactionTimeMs: 5000,
    maxReactionTimeMs: 11000,
    minAnswerTimeMs: 2800,
    maxAnswerTimeMs: 6300,
    strengths: ['science', 'technology'],
  },
  {
    id: 'phoenix',
    name: 'PHOENIX',
    avatar: 'flame',
    color: '#FB923C',
    difficulty: 'EXPERT',
    accuracy: 0.80,
    minReactionTimeMs: 5000,
    maxReactionTimeMs: 11000,
    minAnswerTimeMs: 2500,
    maxAnswerTimeMs: 6000,
    strengths: ['history', 'arts-literature'],
  },
  {
    id: 'viper',
    name: 'VIPER',
    avatar: 'zap',
    color: '#FBBF24',
    difficulty: 'EXPERT',
    accuracy: 0.85,
    minReactionTimeMs: 5000,
    maxReactionTimeMs: 11000,
    minAnswerTimeMs: 2500,
    maxAnswerTimeMs: 5800,
    strengths: ['sports', 'logic'],
  },
  {
    id: 'titan',
    name: 'TITAN',
    avatar: 'shield',
    color: '#F472B6',
    difficulty: 'LEGEND',
    accuracy: 0.90,
    minReactionTimeMs: 5000,
    maxReactionTimeMs: 11000,
    minAnswerTimeMs: 2200,
    maxAnswerTimeMs: 5500,
    strengths: ['mathematics', 'economics'],
  },
  {
    id: 'omega',
    name: 'OMEGA',
    avatar: 'crown',
    color: '#A78BFA',
    difficulty: 'LEGEND',
    accuracy: 0.95,
    minReactionTimeMs: 5000,
    maxReactionTimeMs: 11000,
    minAnswerTimeMs: 2000,
    maxAnswerTimeMs: 5300,
    strengths: [
      'general-knowledge',
      'science',
      'technology',
      'amazing-facts',
    ],
  },
];
