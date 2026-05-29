import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CreatePlanHandler } from './commands/handlers/create-plan.handler';
import { DeletePlanHandler } from './commands/handlers/delete-plan.handler';
import { SetPlanArchiveHandler } from './commands/handlers/set-plan-archive.handler';
import { UpdatePlanHandler } from './commands/handlers/update-plan.handler';
import { GetPlanHandler } from './queries/handlers/get-plan.handler';
import { ListPlansHandler } from './queries/handlers/list-plans.handler';
import { PlansController } from './plans.controller';

const CommandHandlers = [
  CreatePlanHandler,
  UpdatePlanHandler,
  DeletePlanHandler,
  SetPlanArchiveHandler,
];
const QueryHandlers = [ListPlansHandler, GetPlanHandler];

@Module({
  imports: [CqrsModule],
  controllers: [PlansController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class PlansModule {}
