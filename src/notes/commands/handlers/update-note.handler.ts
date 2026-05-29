import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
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
    await this.membership.ensureCanEditPlan(command.planId, command.userId);
    await this.ensureNote(command.planId, command.noteId);
    const note = await this.prisma.note.update({
      where: { id: command.noteId },
      data: { content: command.content },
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
}
