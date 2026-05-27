import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsBoolean, IsDateString, IsOptional, IsString } from 'class-validator';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { TasksService } from './tasks.service';

class CreateTaskDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  assignedTo?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

class UpdateTaskDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsBoolean()
  isDone?: boolean;

  @IsOptional()
  @IsString()
  assignedTo?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

@UseGuards(JwtAuthGuard)
@Controller('plans/:planId/tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  list(@CurrentUser() user: CurrentUserPayload, @Param('planId') planId: string) {
    return this.tasksService.list(user.sub, planId);
  }

  @Post()
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.tasksService.create(user.sub, planId, dto);
  }

  @Patch(':taskId')
  update(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(user.sub, planId, taskId, dto);
  }

  @Delete(':taskId')
  delete(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('taskId') taskId: string,
  ) {
    return this.tasksService.delete(user.sub, planId, taskId);
  }
}
