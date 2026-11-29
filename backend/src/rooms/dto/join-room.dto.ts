import {
  IsString,
  IsOptional,
  IsIn,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class JoinRoomDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value
  )
  @IsString()
  @Matches(/^[A-Z0-9]{6}$/)
  code!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value
  )
  @IsString()
  @MinLength(2)
  @MaxLength(20)
  @Matches(/^[^\p{Cc}\p{Bidi_Control}]+$/u)
  nickname!: string;

  @IsOptional()
  @IsIn(['male', 'female'])
  avatar?: 'male' | 'female';
}
