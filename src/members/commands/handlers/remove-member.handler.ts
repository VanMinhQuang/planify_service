import { BadRequestException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { RemoveMemberCommand } from '../impl/remove-member.command';

@CommandHandler(RemoveMemberCommand)
export class RemoveMemberHandler
  implements ICommandHandler<RemoveMemberCommand>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: RemoveMemberCommand) {
    const { ownerId, planId, memberUserId } = command;
    const plan = await this.membership.ensureOwner(planId, ownerId);
    if (plan.ownerId === memberUserId) {
      throw new BadRequestException('The plan owner cannot be removed');
    }

    await this.prisma.planMember.delete({
      where: { planId_userId: { planId, userId: memberUserId } },
    });
    this.eventBus.publish(
      new ActivityRequestedEvent(
        planId,
        ownerId,
        'removed member',
        memberUserId,
      ),
    );
    this.eventBus.publish(
      new RealtimePlanEvent(planId, 'member:removed', {
        planId,
        userId: memberUserId,
      }),
    );
    return { ok: true };
  }
}
