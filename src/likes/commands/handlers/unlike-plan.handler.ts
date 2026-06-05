import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { UnlikePlanCommand } from '../impl/unlike-plan.command';

@CommandHandler(UnlikePlanCommand)
export class UnlikePlanHandler implements ICommandHandler<UnlikePlanCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: UnlikePlanCommand) {
    await this.membership.ensureCanViewPlan(command.planId, command.userId);

    await this.prisma.planLike.deleteMany({
      where: { planId: command.planId, userId: command.userId },
    });
    const count = await this.prisma.planLike.count({
      where: { planId: command.planId },
    });

    this.eventBus.publish(
      new RealtimePlanEvent(command.planId, 'plan:unliked', {
        planId: command.planId,
        userId: command.userId,
        likeCount: count,
      }),
    );

    return { likedByMe: false, likeCount: count };
  }
}
