import { Global, Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ActivityRequestedHandler } from './handlers/activity-requested.handler';
import { RealtimePlanHandler } from './handlers/realtime-plan.handler';
import { RealtimeUserHandler } from './handlers/realtime-user.handler';

const EventHandlers = [
  ActivityRequestedHandler,
  RealtimePlanHandler,
  RealtimeUserHandler,
];

@Global()
@Module({
  imports: [CqrsModule],
  providers: [...EventHandlers],
})
export class DomainEventsModule {}
