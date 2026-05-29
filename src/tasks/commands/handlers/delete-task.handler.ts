import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { DeleteTaskCommand } from '../impl/delete-task.command';

@CommandHandler(DeleteTaskCommand)
export class DeleteTaskHandler implements ICommandHandler<DeleteTaskCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: DeleteTaskCommand) {
    const { userId, planId, taskId } = command;
    await this.membership.ensureCanEditPlan(planId, userId);
    const task = await this.ensureTask(planId, taskId);
    await this.prisma.task.delete({ where: { id: taskId } });
    this.eventBus.publish(
      new ActivityRequestedEvent(planId, userId, 'deleted task', task.title),
    );
    this.eventBus.publish(
      new RealtimePlanEvent(planId, 'task:deleted', { id: taskId, planId }),
    );
    return { ok: true };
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
