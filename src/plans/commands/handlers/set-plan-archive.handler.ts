import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { SetPlanArchiveCommand } from '../impl/set-plan-archive.command';

@CommandHandler(SetPlanArchiveCommand)
export class SetPlanArchiveHandler
  implements ICommandHandler<SetPlanArchiveCommand>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: SetPlanArchiveCommand) {
    const { userId, planId, isArchived } = command;
    await this.membership.ensureOwner(planId, userId);
    const plan = await this.prisma.plan.update({
      where: { id: planId },
      data: { isArchived },
    });
    this.eventBus.publish(
      new ActivityRequestedEvent(
        planId,
        userId,
        isArchived ? 'archived plan' : 'restored plan',
        plan.title,
      ),
    );
    this.eventBus.publish(new RealtimePlanEvent(planId, 'plan:updated', plan));
    return plan;
  }
}
