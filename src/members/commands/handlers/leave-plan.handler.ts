import { BadRequestException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { LeavePlanCommand } from '../impl/leave-plan.command';

@CommandHandler(LeavePlanCommand)
export class LeavePlanHandler implements ICommandHandler<LeavePlanCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: LeavePlanCommand) {
    const { userId, planId } = command;
    const plan = await this.membership.ensureMember(planId, userId);
    if (plan.ownerId === userId) {
      throw new BadRequestException(
        'Owner must transfer ownership before leaving',
      );
    }

    await this.prisma.planMember.delete({
      where: { planId_userId: { planId, userId } },
    });
    this.eventBus.publish(
      new ActivityRequestedEvent(planId, userId, 'left plan'),
    );
    this.eventBus.publish(
      new RealtimePlanEvent(planId, 'member:removed', { planId, userId }),
    );
    return { ok: true };
  }
}
