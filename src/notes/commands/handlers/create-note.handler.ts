import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { NoteType } from '@prisma/client';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CreateNoteCommand } from '../impl/create-note.command';

@CommandHandler(CreateNoteCommand)
export class CreateNoteHandler implements ICommandHandler<CreateNoteCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: CreateNoteCommand) {
    const { input } = command;
    await this.membership.ensureCanEditPlan(command.planId, command.userId);
    if (input.assignedTo) {
      await this.membership.ensureUserInPlan(command.planId, input.assignedTo);
    }
    if (input.taskId) {
      await this.ensureTask(command.planId, input.taskId);
    }
    const note = await this.prisma.note.create({
      data: {
        planId: command.planId,
        content: input.content,
        topic: input.topic,
        type: normalizeNoteType(input.type),
        assignedTo: input.assignedTo,
        taskId: input.taskId,
        createdBy: command.userId,
      },
      include: {
        creator: { select: safeUserSelect },
        assignee: { select: safeUserSelect },
        task: { select: { id: true, title: true } },
      },
    });
    this.eventBus.publish(
      new ActivityRequestedEvent(command.planId, command.userId, 'added note'),
    );
    this.eventBus.publish(
      new RealtimePlanEvent(command.planId, 'note:created', note),
    );
    return note;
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

function normalizeNoteType(value?: NoteType | string) {
  if (!value) {
    return NoteType.GENERAL;
  }
  const normalized = value.toUpperCase();
  return Object.values(NoteType).includes(normalized as NoteType)
    ? (normalized as NoteType)
    : NoteType.GENERAL;
}
