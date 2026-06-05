import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { UnlikePlanCommentCommand } from '../impl/unlike-plan-comment.command';

@CommandHandler(UnlikePlanCommentCommand)
export class UnlikePlanCommentHandler
  implements ICommandHandler<UnlikePlanCommentCommand>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: UnlikePlanCommentCommand) {
    await this.membership.ensureCanViewPlan(command.planId, command.userId);
    await this.ensureComment(command.planId, command.commentId);
    await this.prisma.planCommentLike.deleteMany({
      where: { commentId: command.commentId, userId: command.userId },
    });
    const likeCount = await this.prisma.planCommentLike.count({
      where: { commentId: command.commentId },
    });
    this.eventBus.publish(
      new RealtimePlanEvent(command.planId, 'comment:unliked', {
        planId: command.planId,
        commentId: command.commentId,
        userId: command.userId,
        likeCount,
      }),
    );
    return { likedByMe: false, likeCount };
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
