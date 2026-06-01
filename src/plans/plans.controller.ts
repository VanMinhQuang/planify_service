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
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { PlanCategory } from '@prisma/client';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { PaginationQueryDto } from '../common/pagination/pagination.dto';
import { CreatePlanCommand } from './commands/impl/create-plan.command';
import { DeletePlanCommand } from './commands/impl/delete-plan.command';
import { SetPlanArchiveCommand } from './commands/impl/set-plan-archive.command';
import { UpdatePlanCommand } from './commands/impl/update-plan.command';
import { CreatePlanDto, PlanListStatus, UpdatePlanDto } from './dto/plan.dto';
import { GetPlanQuery } from './queries/impl/get-plan.query';
import { ListPlansQuery } from './queries/impl/list-plans.query';

@UseGuards(JwtAuthGuard)
@Controller('plans')
export class PlansController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  list(
    @CurrentUser() user: CurrentUserPayload,
    @Query('status') status?: PlanListStatus,
    @Query('category') category?: PlanCategory,
    @Query() pagination?: PaginationQueryDto,
  ) {
    return this.queryBus.execute(
      new ListPlansQuery(user.sub, { status, category }, pagination ?? new PaginationQueryDto()),
    );
  }

  @Post()
  create(@CurrentUser() user: CurrentUserPayload, @Body() dto: CreatePlanDto) {
    return this.commandBus.execute(new CreatePlanCommand(user.sub, dto));
  }

  @Get(':planId')
  get(@CurrentUser() user: CurrentUserPayload, @Param('planId') planId: string) {
    return this.queryBus.execute(new GetPlanQuery(user.sub, planId));
  }

  @Patch(':planId')
  update(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Body() dto: UpdatePlanDto,
  ) {
    return this.commandBus.execute(new UpdatePlanCommand(user.sub, planId, dto));
  }

  @Delete(':planId')
  delete(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
  ) {
    return this.commandBus.execute(new DeletePlanCommand(user.sub, planId));
  }

  @Post(':planId/archive')
  archive(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
  ) {
    return this.commandBus.execute(
      new SetPlanArchiveCommand(user.sub, planId, true),
    );
  }

  @Post(':planId/restore')
  restore(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
  ) {
    return this.commandBus.execute(
      new SetPlanArchiveCommand(user.sub, planId, false),
    );
  }
}
