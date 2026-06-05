import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { DeleteNoteCommand } from '../impl/delete-note.command';

@CommandHandler(DeleteNoteCommand)
export class DeleteNoteHandler implements ICommandHandler<DeleteNoteCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: DeleteNoteCommand) {
    await this.membership.ensureCanEditPlan(command.planId, command.userId);
    await this.ensureNote(command.planId, command.noteId);
    await this.prisma.note.delete({ where: { id: command.noteId } });
    this.eventBus.publish(
      new ActivityRequestedEvent(command.planId, command.userId, 'deleted note'),
    );
    this.eventBus.publish(
      new RealtimePlanEvent(command.planId, 'note:deleted', {
        id: command.noteId,
        planId: command.planId,
      }),
    );
    return { ok: true };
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
}
