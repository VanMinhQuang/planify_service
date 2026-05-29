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
    const comment = await this.prisma.planComment.create({
      data: {
        planId: command.planId,
        userId: command.userId,
        content: command.content.trim(),
      },
      include: { user: { select: safeUserSelect } },
    });
    this.eventBus.publish(
      new RealtimePlanEvent(command.planId, 'comment:created', comment),
    );
    return comment;
  }
}
