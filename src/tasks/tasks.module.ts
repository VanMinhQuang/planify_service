import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CreateTaskHandler } from './commands/handlers/create-task.handler';
import { DeleteTaskHandler } from './commands/handlers/delete-task.handler';
import { UpdateTaskHandler } from './commands/handlers/update-task.handler';
import { ListTasksHandler } from './queries/handlers/list-tasks.handler';
import { TasksController } from './tasks.controller';

const CommandHandlers = [
  CreateTaskHandler,
  UpdateTaskHandler,
  DeleteTaskHandler,
];
const QueryHandlers = [ListTasksHandler];

@Module({
  imports: [CqrsModule],
  controllers: [TasksController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class TasksModule {}
