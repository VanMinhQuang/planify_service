import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { NoteType } from '@prisma/client';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { UpdateNoteCommand } from '../impl/update-note.command';

@CommandHandler(UpdateNoteCommand)
export class UpdateNoteHandler implements ICommandHandler<UpdateNoteCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: UpdateNoteCommand) {
    const { input } = command;
    await this.membership.ensureCanEditPlan(command.planId, command.userId);
    if (input.assignedTo) {
      await this.membership.ensureUserInPlan(command.planId, input.assignedTo);
    }
    if (input.taskId) {
      await this.ensureTask(command.planId, input.taskId);
    }
    await this.ensureNote(command.planId, command.noteId);
    const note = await this.prisma.note.update({
      where: { id: command.noteId },
      data: {
        content: input.content,
        topic: input.topic,
        type: normalizeNoteType(input.type),
        assignedTo: input.assignedTo,
        taskId: input.taskId,
      },
      include: {
        creator: { select: safeUserSelect },
        assignee: { select: safeUserSelect },
        task: { select: { id: true, title: true } },
      },
    });
    this.eventBus.publish(
      new ActivityRequestedEvent(command.planId, command.userId, 'updated note'),
    );
    this.eventBus.publish(
      new RealtimePlanEvent(command.planId, 'note:updated', note),
    );
    return note;
  }

  private async ensureNote(planId: string, noteId: string) {
    const note = await this.prisma.note.findFirst({
      where: { id: noteId, planId },
    });
    if (!note) {
      throw new NotFoundException('Note not found');
    }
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
    return undefined;
  }
  const normalized = value.toUpperCase();
  return Object.values(NoteType).includes(normalized as NoteType)
    ? (normalized as NoteType)
    : undefined;
}
