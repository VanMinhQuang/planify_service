import {
  BadRequestException,
  ConflictException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PlanMemberRole } from '@prisma/client';
import { randomBytes } from 'crypto';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { NotificationsService } from '../../../notifications/notifications.service';
import { CreateInviteCommand } from '../impl/create-invite.command';

@CommandHandler(CreateInviteCommand)
export class CreateInviteHandler
  implements ICommandHandler<CreateInviteCommand>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService,
  ) { }
    private readonly logger = new Logger(NotificationsService.name);
  

  async execute(command: CreateInviteCommand) {
    const plan = await this.membership.ensureOwner(
      command.planId,
      command.userId,
    );
    if (command.role === PlanMemberRole.OWNER) {
      throw new BadRequestException('Invite role cannot be OWNER');
    }
    if (command.inviteeId === command.userId) {
      throw new BadRequestException('You cannot invite yourself');
    }

    if (command.inviteeId) {
      const [invitee, existingMember, pendingInvite, creator] =
        await Promise.all([
          this.prisma.user.findUnique({
            where: { id: command.inviteeId },
            select: { id: true },
          }),
          this.prisma.planMember.findUnique({
            where: {
              planId_userId: {
                planId: command.planId,
                userId: command.inviteeId,
              },
            },
          }),
          this.prisma.inviteCode.findFirst({
            where: {
              planId: command.planId,
              inviteeId: command.inviteeId,
              status: 'PENDING',
              OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            include: this.inviteInclude(),
          }),
          this.prisma.user.findUnique({
            where: { id: command.userId },
            select: { name: true },
          }),
        ]);

      if (!invitee) {
        throw new NotFoundException('Invitee not found');
      }
      if (existingMember) {
        throw new ConflictException('User is already a plan member');
      }
      if (pendingInvite) {
        return this.withUrl(pendingInvite);
      }

      this.logger.log(`Creating invite for user=${command.inviteeId} plan=${command.planId}`);

      const invite = await this.prisma.inviteCode.create({
        data: {
          code: randomBytes(9).toString('base64url'),
          planId: command.planId,
          createdBy: command.userId,
          inviteeId: command.inviteeId,
          role: command.role,
          expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
        },
        include: this.inviteInclude(),
      });

      await this.notifications.createPlanInvitation({
        userId: command.inviteeId,
        actorName: creator?.name ?? 'Someone',
        planId: command.planId,
        planTitle: plan.title,
        inviteId: invite.id,
        code: invite.code,
      });

      return this.withUrl(invite);
    }

    const code = randomBytes(9).toString('base64url');
    const invite = await this.prisma.inviteCode.create({
      data: {
        code,
        planId: command.planId,
        createdBy: command.userId,
        role: command.role,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      },
      include: this.inviteInclude(),
    });

    return this.withUrl(invite);
  }

  private withUrl<T extends { code: string }>(invite: T) {
    return {
      ...invite,
      url: `${this.config.get<string>('APP_DEEP_LINK_BASE')}/${invite.code}`,
    };
  }

  private inviteInclude() {
    return {
      plan: {
        select: {
          id: true,
          title: true,
          category: true,
          startDate: true,
          endDate: true,
          coverImageUrl: true,
        },
      },
      creator: {
        select: { id: true, name: true, avatarUrl: true },
      },
      invitee: {
        select: { id: true, name: true, avatarUrl: true },
      },
    } as const;
  }
}
