import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { LikePlanCommand } from '../impl/like-plan.command';

@CommandHandler(LikePlanCommand)
export class LikePlanHandler implements ICommandHandler<LikePlanCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: LikePlanCommand) {
    await this.membership.ensureCanViewPlan(command.planId, command.userId);

    const like = await this.prisma.planLike.upsert({
      where: {
        planId_userId: {
          planId: command.planId,
          userId: command.userId,
        },
      },
      update: {},
      create: {
        planId: command.planId,
        userId: command.userId,
      },
    });
    const count = await this.prisma.planLike.count({
      where: { planId: command.planId },
    });

    this.eventBus.publish(
      new RealtimePlanEvent(command.planId, 'plan:liked', {
        planId: command.planId,
        userId: command.userId,
        likeCount: count,
      }),
    );

    return { likedByMe: true, likeCount: count, like };
  }
}
