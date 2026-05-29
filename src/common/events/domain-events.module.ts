import { Global, Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ActivityRequestedHandler } from './handlers/activity-requested.handler';
import { RealtimePlanHandler } from './handlers/realtime-plan.handler';

const EventHandlers = [ActivityRequestedHandler, RealtimePlanHandler];

@Global()
@Module({
  imports: [CqrsModule],
  providers: [...EventHandlers],
})
export class DomainEventsModule {}
