import {
  BadRequestException,
  GoneException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { InviteStatus } from "@prisma/client";
import { PrismaService } from "../../../common/prisma/prisma.service";
import { DeclineInvitationCommand } from "../impl/decline-invitation.command";

@CommandHandler(DeclineInvitationCommand)
export class DeclineInvitationHandler implements ICommandHandler<DeclineInvitationCommand> {
  private readonly logger = new Logger(DeclineInvitationHandler.name);

  constructor(private readonly prisma: PrismaService) {}

  async execute(command: DeclineInvitationCommand) {
    this.logger.log(
      JSON.stringify({
        event: "invite.decline.start",
        inviteId: command.inviteId,
        userId: command.userId,
      }),
    );
    const invite = await this.prisma.inviteCode.findFirst({
      where: { id: command.inviteId, inviteeId: command.userId },
    });

    if (!invite) {
      throw new NotFoundException("Invitation not found");
    }
    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new GoneException("Invitation expired");
    }
    if (invite.status === InviteStatus.ACCEPTED) {
      throw new BadRequestException("Invitation already accepted");
    }

    const declined = await this.prisma.inviteCode.update({
      where: { id: invite.id },
      data: {
        status: InviteStatus.DECLINED,
        respondedAt: new Date(),
      },
      include: {
        plan: true,
        creator: { select: { id: true, name: true, avatarUrl: true } },
        invitee: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    this.logger.log(
      JSON.stringify({
        event: "invite.decline.finish",
        inviteId: command.inviteId,
        planId: declined.planId,
        userId: command.userId,
      }),
    );
    return declined;
  }
}
