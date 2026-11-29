import {
  IsIn,
  IsInt,
  IsArray,
  IsUUID,
  IsString,
  ArrayUnique,
  ArrayMaxSize,
  ValidateIf,
  Min,
  Max,
} from 'class-validator';

export class CreateRoomDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(16)
  @IsUUID('all', { each: true })
  categoryIds: string[] = [];

  @ValidateIf((_, value) => value !== undefined)
  @IsIn([
    'LOCAL',
    'ONLINE',
    'SOLO_TRAINING',
    'SOLO_BATTLE',
    'HYBRID',
  ])
  mode:
    | 'LOCAL'
    | 'ONLINE'
    | 'SOLO_TRAINING'
    | 'SOLO_BATTLE'
    | 'HYBRID' = 'LOCAL';

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(['fr', 'en', 'de'])
  language: 'fr' | 'en' | 'de' = 'fr';

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(8)
  maxPlayers: number = 8;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(7)
  botCount: number = 0;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(7)
  @IsString({ each: true })
  @IsIn([
    'nova',
    'echo',
    'atlas',
    'orion',
    'phoenix',
    'viper',
    'titan',
    'omega',
  ], { each: true })
  botProfileIds: string[] = [];

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(5)
  @Max(50)
  questionCount: number = 10;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(5)
  @Max(30)
  buzzTimeSeconds: number = 15;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(5)
  @Max(30)
  answerTimeSeconds: number = 10;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(['EASY', 'MEDIUM', 'HARD', 'MIXED'])
  difficulty:
    | 'EASY'
    | 'MEDIUM'
    | 'HARD'
    | 'MIXED' = 'MIXED';
}
