import {
  BadRequestException,
  ForbiddenException,
  GoneException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { CommandHandler, EventBus, ICommandHandler } from "@nestjs/cqrs";
import { InviteStatus, PlanMemberRole } from "@prisma/client";
import { ActivityRequestedEvent } from "../../../common/events/impl/activity-requested.event";
import { RealtimePlanEvent } from "../../../common/events/impl/realtime-plan.event";
import { MembershipService } from "../../../common/membership/membership.service";
import { PrismaService } from "../../../common/prisma/prisma.service";
import { AcceptInvitationCommand } from "../impl/accept-invitation.command";

@CommandHandler(AcceptInvitationCommand)
export class AcceptInvitationHandler implements ICommandHandler<AcceptInvitationCommand> {
  private readonly logger = new Logger(AcceptInvitationHandler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: AcceptInvitationCommand) {
    this.logger.log(
      JSON.stringify({
        event: "invite.accept.start",
        inviteId: command.inviteId,
        userId: command.userId,
      }),
    );
    const invite = await this.prisma.inviteCode.findFirst({
      where: { id: command.inviteId, inviteeId: command.userId },
      include: { plan: true },
    });

    if (!invite) {
      throw new NotFoundException("Invitation not found");
    }
    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new GoneException("Invitation expired");
    }
    if (invite.status === InviteStatus.DECLINED) {
      throw new BadRequestException("Invitation was declined");
    }
    if (invite.status === InviteStatus.ACCEPTED) {
      return this.prisma.planMember.findUnique({
        where: {
          planId_userId: {
            planId: invite.planId,
            userId: command.userId,
          },
        },
      });
    }

    const memberCount = await this.membership.countMembers(invite.planId);
    if (memberCount >= 20) {
      throw new BadRequestException("Plan member limit reached");
    }
    if (invite.role === PlanMemberRole.OWNER) {
      throw new ForbiddenException("Invitation role is invalid");
    }

    const membership = await this.prisma.$transaction(async (tx) => {
      const db = tx as unknown as PrismaService;
      const createdMembership = await db.planMember.upsert({
        where: {
          planId_userId: {
            planId: invite.planId,
            userId: command.userId,
          },
        },
        update: {},
        create: {
          planId: invite.planId,
          userId: command.userId,
          role: invite.role,
        },
      });

      await db.inviteCode.update({
        where: { id: invite.id },
        data: {
          status: InviteStatus.ACCEPTED,
          respondedAt: new Date(),
        },
      });

      return createdMembership;
    });

    this.eventBus.publish(
      new ActivityRequestedEvent(invite.planId, command.userId, "joined plan"),
    );
    this.eventBus.publish(
      new RealtimePlanEvent(invite.planId, "member:joined", membership),
    );

    this.logger.log(
      JSON.stringify({
        event: "invite.accept.finish",
        inviteId: command.inviteId,
        planId: invite.planId,
        userId: command.userId,
        role: membership.role,
      }),
    );
    return membership;
  }
}
