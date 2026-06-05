import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { DeletePlanCommentCommand } from '../impl/delete-plan-comment.command';

@CommandHandler(DeletePlanCommentCommand)
export class DeletePlanCommentHandler
  implements ICommandHandler<DeletePlanCommentCommand>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: DeletePlanCommentCommand) {
    const plan = await this.membership.ensureCanViewPlan(
      command.planId,
      command.userId,
    );
    const comment = await this.prisma.planComment.findFirst({
      where: { id: command.commentId, planId: command.planId },
    });
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }
    if (comment.userId !== command.userId && plan.ownerId !== command.userId) {
      throw new ForbiddenException('You cannot delete this comment');
    }

    await this.prisma.planComment.delete({ where: { id: command.commentId } });
    this.eventBus.publish(
      new RealtimePlanEvent(command.planId, 'comment:deleted', {
        id: command.commentId,
        planId: command.planId,
      }),
    );
    return { ok: true };
  }
}
