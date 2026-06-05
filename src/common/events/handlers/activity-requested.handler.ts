import { EventBus, EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityRequestedEvent } from '../impl/activity-requested.event';
import { RealtimePlanEvent } from '../impl/realtime-plan.event';

@EventsHandler(ActivityRequestedEvent)
export class ActivityRequestedHandler
  implements IEventHandler<ActivityRequestedEvent>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventBus: EventBus,
  ) {}

  async handle(event: ActivityRequestedEvent) {
    const activity = await this.prisma.activity.create({
      data: {
        planId: event.planId,
        userId: event.userId,
        action: event.action,
        targetTitle: event.targetTitle,
      },
    });
    this.eventBus.publish(
      new RealtimePlanEvent(event.planId, 'activity:created', activity),
    );
  }
}
