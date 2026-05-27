import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PlanCategory } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { PlansService } from './plans.service';

class CreatePlanDto {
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
}

class UpdatePlanDto {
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
}

@UseGuards(JwtAuthGuard)
@Controller('plans')
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  @Get()
  list(
    @CurrentUser() user: CurrentUserPayload,
    @Query('status') status?: 'upcoming' | 'past' | 'archived',
    @Query('category') category?: PlanCategory,
  ) {
    return this.plansService.list(user.sub, { status, category });
  }

  @Post()
  create(@CurrentUser() user: CurrentUserPayload, @Body() dto: CreatePlanDto) {
    return this.plansService.create(user.sub, dto);
  }

  @Get(':planId')
  get(@CurrentUser() user: CurrentUserPayload, @Param('planId') planId: string) {
    return this.plansService.get(user.sub, planId);
  }

  @Patch(':planId')
  update(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Body() dto: UpdatePlanDto,
  ) {
    return this.plansService.update(user.sub, planId, dto);
  }

  @Delete(':planId')
  delete(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
  ) {
    return this.plansService.delete(user.sub, planId);
  }

  @Post(':planId/archive')
  archive(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
  ) {
    return this.plansService.setArchive(user.sub, planId, true);
  }

  @Post(':planId/restore')
  restore(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
  ) {
    return this.plansService.setArchive(user.sub, planId, false);
  }
}
