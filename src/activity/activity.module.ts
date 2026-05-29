import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ActivityController } from './activity.controller';
import { ListActivityHandler } from './queries/handlers/list-activity.handler';

const QueryHandlers = [ListActivityHandler];

@Module({
  imports: [CqrsModule],
  controllers: [ActivityController],
  providers: [...QueryHandlers],
})
export class ActivityModule {}
