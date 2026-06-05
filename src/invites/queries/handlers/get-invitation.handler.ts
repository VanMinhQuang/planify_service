import { ForbiddenException, GoneException, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { GetInvitationQuery } from '../impl/get-invitation.query';

@QueryHandler(GetInvitationQuery)
export class GetInvitationHandler implements IQueryHandler<GetInvitationQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: GetInvitationQuery) {
    const invite = await this.prisma.inviteCode.findFirst({
      where: {
        id: query.inviteId,
        OR: [{ inviteeId: query.userId }, { createdBy: query.userId }],
      },
      include: {
        plan: {
          select: {
            id: true,
            title: true,
            description: true,
            category: true,
            startDate: true,
            endDate: true,
            coverImageUrl: true,
            ownerId: true,
          },
        },
        creator: { select: { id: true, name: true, avatarUrl: true } },
        invitee: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    if (!invite) {
      throw new NotFoundException('Invitation not found');
    }
    if (invite.inviteeId !== query.userId && invite.createdBy !== query.userId) {
      throw new ForbiddenException('You cannot view this invitation');
    }
    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new GoneException('Invitation expired');
    }

    return invite;
  }
}
