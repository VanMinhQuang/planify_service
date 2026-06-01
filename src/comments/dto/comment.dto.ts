import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreatePlanCommentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  content!: string;

  @IsOptional()
  @IsString()
  parentCommentId?: string;
}
