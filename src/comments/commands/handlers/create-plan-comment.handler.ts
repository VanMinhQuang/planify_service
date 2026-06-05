import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CreatePlanCommentCommand } from '../impl/create-plan-comment.command';

@CommandHandler(CreatePlanCommentCommand)
export class CreatePlanCommentHandler
  implements ICommandHandler<CreatePlanCommentCommand>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: CreatePlanCommentCommand) {
    await this.membership.ensureCanViewPlan(command.planId, command.userId);
    if (command.parentCommentId) {
      const parent = await this.prisma.planComment.findFirst({
        where: { id: command.parentCommentId, planId: command.planId },
      });
      if (!parent) {
        throw new NotFoundException('Parent comment not found');
      }
      if (parent.parentId) {
        throw new BadRequestException('Replies can only be one level deep');
      }
    }

    const comment = await this.prisma.planComment.create({
      data: {
        planId: command.planId,
        userId: command.userId,
        parentId: command.parentCommentId,
        content: command.content.trim(),
      },
      include: {
        user: { select: safeUserSelect },
        likes: { where: { userId: command.userId }, select: { id: true } },
        _count: { select: { likes: true, replies: true } },
      },
    });
    this.eventBus.publish(
      new RealtimePlanEvent(
        command.planId,
        command.parentCommentId ? 'comment:reply_created' : 'comment:created',
        comment,
      ),
    );
    return comment;
  }
}
