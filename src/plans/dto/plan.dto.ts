import { PlanCategory, PlanVisibility } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreatePlanDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(PlanCategory)
  category!: PlanCategory;

  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsEnum(PlanVisibility)
  visibility?: PlanVisibility;

  @IsOptional()
  @IsBoolean()
  isSharedToFeed?: boolean;
}

export class UpdatePlanDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(PlanCategory)
  category?: PlanCategory;

  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsBoolean()
  isArchived?: boolean;

  @IsOptional()
  @IsEnum(PlanVisibility)
  visibility?: PlanVisibility;

  @IsOptional()
  @IsBoolean()
  isSharedToFeed?: boolean;
}

export type PlanListStatus = 'upcoming' | 'past' | 'archived';
