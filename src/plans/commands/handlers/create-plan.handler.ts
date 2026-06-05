import { BadRequestException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { PlanMemberRole, UploadedFileKind } from '@prisma/client';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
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
      const db = tx as unknown as PrismaService;
      const created = await db.plan.create({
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
      await db.planMember.create({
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
    return this.prisma.plan.findUniqueOrThrow({
      where: { id: plan.id },
      include: {
        members: { include: { user: { select: safeUserSelect } } },
        tasks: true,
        notes: true,
        activities: { orderBy: { createdAt: 'desc' }, take: 30 },
        uploadedFiles: {
          where: { kind: UploadedFileKind.PLAN_COVER },
          orderBy: { createdAt: 'asc' },
        },
        likes: { where: { userId }, select: { id: true } },
        _count: { select: { comments: true, likes: true } },
      },
    });
  }

  private assertDateRange(startDate: string, endDate: string) {
    if (new Date(startDate) > new Date(endDate)) {
      throw new BadRequestException('startDate must be before endDate');
    }
  }
}
