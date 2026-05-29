import { BadRequestException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { UpdatePlanCommand } from '../impl/update-plan.command';

@CommandHandler(UpdatePlanCommand)
export class UpdatePlanHandler implements ICommandHandler<UpdatePlanCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: UpdatePlanCommand) {
    const { userId, planId, input } = command;
    const ownerOnlyChange =
      input.visibility !== undefined ||
      input.isSharedToFeed !== undefined ||
      input.isArchived !== undefined;
    if (ownerOnlyChange) {
      await this.membership.ensureOwner(planId, userId);
    } else {
      await this.membership.ensureCanEditPlan(planId, userId);
    }
    if (input.startDate && input.endDate) {
      this.assertDateRange(input.startDate, input.endDate);
    }

    const plan = await this.prisma.plan.update({
      where: { id: planId },
      data: {
        ...input,
        startDate: input.startDate ? new Date(input.startDate) : undefined,
        endDate: input.endDate ? new Date(input.endDate) : undefined,
      },
    });

    this.eventBus.publish(
      new ActivityRequestedEvent(planId, userId, 'updated plan', plan.title),
    );
    this.eventBus.publish(new RealtimePlanEvent(planId, 'plan:updated', plan));
    if (input.isSharedToFeed === true) {
      this.eventBus.publish(
        new RealtimePlanEvent(planId, 'feed:plan_shared', plan),
      );
    }
    return plan;
  }

  private assertDateRange(startDate: string, endDate: string) {
    if (new Date(startDate) > new Date(endDate)) {
      throw new BadRequestException('startDate must be before endDate');
    }
  }
}
