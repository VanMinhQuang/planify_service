import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { ActivityRequestedEvent } from '../../../common/events/impl/activity-requested.event';
import { RealtimePlanEvent } from '../../../common/events/impl/realtime-plan.event';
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
    await this.membership.ensureCanEditPlan(command.planId, command.userId);
    const note = await this.prisma.note.create({
      data: {
        planId: command.planId,
        content: command.content,
        createdBy: command.userId,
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
}
