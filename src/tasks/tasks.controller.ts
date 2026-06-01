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
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { PaginationQueryDto } from '../common/pagination/pagination.dto';
import { CreateTaskCommand } from './commands/impl/create-task.command';
import { DeleteTaskCommand } from './commands/impl/delete-task.command';
import { UpdateTaskCommand } from './commands/impl/update-task.command';
import { CreateTaskDto, UpdateTaskDto } from './dto/task.dto';
import { ListTasksQuery } from './queries/impl/list-tasks.query';

@UseGuards(JwtAuthGuard)
@Controller('plans/:planId/tasks')
export class TasksController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  list(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.queryBus.execute(new ListTasksQuery(user.sub, planId, pagination));
  }

  @Post()
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.commandBus.execute(new CreateTaskCommand(user.sub, planId, dto));
  }

  @Patch(':taskId')
  update(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.commandBus.execute(
      new UpdateTaskCommand(user.sub, planId, taskId, dto),
    );
  }

  @Delete(':taskId')
  delete(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('taskId') taskId: string,
  ) {
    return this.commandBus.execute(
      new DeleteTaskCommand(user.sub, planId, taskId),
    );
  }
}
