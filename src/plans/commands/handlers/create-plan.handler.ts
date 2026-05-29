import { BadRequestException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { PlanMemberRole } from '@prisma/client';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CreatePlanCommand } from '../impl/create-plan.command';

@CommandHandler(CreatePlanCommand)
export class CreatePlanHandler implements ICommandHandler<CreatePlanCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: CreatePlanCommand) {
    const { userId, input } = command;
    this.assertDateRange(input.startDate, input.endDate);

    const plan = await this.prisma.$transaction(async (tx) => {
      const created = await tx.plan.create({
        data: {
          title: input.title,
          description: input.description,
          category: input.category,
          coverImageUrl: input.coverImageUrl,
          startDate: new Date(input.startDate),
          endDate: new Date(input.endDate),
          visibility: input.visibility,
          isSharedToFeed: input.isSharedToFeed,
          ownerId: userId,
        },
      });
      await tx.planMember.create({
        data: { planId: created.id, userId, role: PlanMemberRole.OWNER },
      });
      return created;
    });

    this.eventBus.publish(
      new ActivityRequestedEvent(plan.id, userId, 'created plan', plan.title),
    );
    this.eventBus.publish(new RealtimePlanEvent(plan.id, 'plan:updated', plan));
    if (plan.isSharedToFeed) {
      this.eventBus.publish(
        new RealtimePlanEvent(plan.id, 'feed:plan_shared', plan),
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
