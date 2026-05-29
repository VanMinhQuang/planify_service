import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { DeletePlanCommand } from '../impl/delete-plan.command';

@CommandHandler(DeletePlanCommand)
export class DeletePlanHandler implements ICommandHandler<DeletePlanCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: DeletePlanCommand) {
    const { userId, planId } = command;
    await this.membership.ensureOwner(planId, userId);
    const plan = await this.prisma.plan.update({
      where: { id: planId },
      data: { deletedAt: new Date() },
    });
    this.eventBus.publish(new RealtimePlanEvent(planId, 'plan:updated', plan));
    return { ok: true };
  }
}
