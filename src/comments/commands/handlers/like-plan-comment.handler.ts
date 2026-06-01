import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { LikePlanCommentCommand } from '../impl/like-plan-comment.command';

@CommandHandler(LikePlanCommentCommand)
export class LikePlanCommentHandler
  implements ICommandHandler<LikePlanCommentCommand>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: LikePlanCommentCommand) {
    await this.membership.ensureCanViewPlan(command.planId, command.userId);
    await this.ensureComment(command.planId, command.commentId);
    const like = await this.prisma.planCommentLike.upsert({
      where: {
        commentId_userId: {
          commentId: command.commentId,
          userId: command.userId,
        },
      },
      update: {},
      create: { commentId: command.commentId, userId: command.userId },
    });
    const likeCount = await this.prisma.planCommentLike.count({
      where: { commentId: command.commentId },
    });
    this.eventBus.publish(
      new RealtimePlanEvent(command.planId, 'comment:liked', {
        planId: command.planId,
        commentId: command.commentId,
        userId: command.userId,
        likeCount,
      }),
    );
    return { likedByMe: true, likeCount, like };
  }

  private async ensureComment(planId: string, commentId: string) {
    const comment = await this.prisma.planComment.findFirst({
      where: { id: commentId, planId },
    });
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }
  }
}
