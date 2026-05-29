import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { PlanMemberRole } from '@prisma/client';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { UpdateMemberRoleCommand } from '../impl/update-member-role.command';

@CommandHandler(UpdateMemberRoleCommand)
export class UpdateMemberRoleHandler
  implements ICommandHandler<UpdateMemberRoleCommand>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: UpdateMemberRoleCommand) {
    const { ownerId, planId, memberUserId, role } = command;
    const plan = await this.membership.ensureOwner(planId, ownerId);
    if (plan.ownerId === memberUserId || role === PlanMemberRole.OWNER) {
      throw new BadRequestException('Owner role cannot be changed');
    }

    const member = await this.prisma.planMember
      .update({
        where: { planId_userId: { planId, userId: memberUserId } },
        data: { role },
      })
      .catch(() => {
        throw new NotFoundException('Member not found');
      });

    this.eventBus.publish(
      new ActivityRequestedEvent(planId, ownerId, 'updated member role', role),
    );
    this.eventBus.publish(
      new RealtimePlanEvent(planId, 'member:updated', member),
    );
    return member;
  }
}
