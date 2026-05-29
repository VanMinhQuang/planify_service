import {
  BadRequestException,
  GoneException,
  NotFoundException,
} from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { PlanMemberRole } from '@prisma/client';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { JoinInviteCommand } from '../impl/join-invite.command';

@CommandHandler(JoinInviteCommand)
export class JoinInviteHandler implements ICommandHandler<JoinInviteCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: JoinInviteCommand) {
    const invite = await this.getInvite(command.code);
    const memberCount = await this.membership.countMembers(invite.planId);
    if (memberCount >= 20) {
      throw new BadRequestException('Plan member limit reached');
    }

    const membership = await this.prisma.planMember.upsert({
      where: {
        planId_userId: { planId: invite.planId, userId: command.userId },
      },
      update: {},
      create: {
        planId: invite.planId,
        userId: command.userId,
        role: PlanMemberRole.EDITOR,
      },
    });

    this.eventBus.publish(
      new ActivityRequestedEvent(invite.planId, command.userId, 'joined plan'),
    );
    this.eventBus.publish(
      new RealtimePlanEvent(invite.planId, 'member:joined', membership),
    );
    return membership;
  }

  private async getInvite(code: string) {
    const invite = await this.prisma.inviteCode.findUnique({
      where: { code },
      include: { plan: true },
    });
    if (!invite) {
      throw new NotFoundException('Invite not found');
    }
    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new GoneException('Invite expired');
    }
    return invite;
  }
}
