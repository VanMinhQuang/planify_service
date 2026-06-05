import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CreateTaskCommand } from '../impl/create-task.command';

@CommandHandler(CreateTaskCommand)
export class CreateTaskHandler implements ICommandHandler<CreateTaskCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: CreateTaskCommand) {
    const { userId, planId, input } = command;
    await this.membership.ensureCanEditPlan(planId, userId);
    if (input.assignedTo) {
      await this.membership.ensureUserInPlan(planId, input.assignedTo);
    }

    const task = await this.prisma.task.create({
      data: {
        planId,
        title: input.title,
        description: input.description,
        locationName: input.locationName,
        locationLat: input.locationLat,
        locationLng: input.locationLng,
        assignedTo: input.assignedTo,
        dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
        createdBy: userId,
      },
    });
    this.eventBus.publish(
      new ActivityRequestedEvent(planId, userId, 'added task', task.title),
    );
    this.eventBus.publish(new RealtimePlanEvent(planId, 'task:created', task));
    return task;
  }
}
