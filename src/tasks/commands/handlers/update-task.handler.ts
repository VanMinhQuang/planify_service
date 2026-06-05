import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { UpdateTaskCommand } from '../impl/update-task.command';

@CommandHandler(UpdateTaskCommand)
export class UpdateTaskHandler implements ICommandHandler<UpdateTaskCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: UpdateTaskCommand) {
    const { userId, planId, taskId, input } = command;
    await this.membership.ensureCanEditPlan(planId, userId);
    if (input.assignedTo) {
      await this.membership.ensureUserInPlan(planId, input.assignedTo);
    }
    await this.ensureTask(planId, taskId);

    const task = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        title: input.title,
        description: input.description,
        locationName: input.locationName,
        locationLat: input.locationLat,
        locationLng: input.locationLng,
        isDone: input.isDone,
        assignedTo: input.assignedTo,
        dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
      },
    });
    this.eventBus.publish(
      new ActivityRequestedEvent(
        planId,
        userId,
        input.isDone === true ? 'ticked task' : 'updated task',
        task.title,
      ),
    );
    this.eventBus.publish(new RealtimePlanEvent(planId, 'task:updated', task));
    return task;
  }

  private async ensureTask(planId: string, taskId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, planId },
    });
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return task;
  }
}
