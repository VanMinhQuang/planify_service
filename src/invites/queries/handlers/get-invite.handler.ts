import { GoneException, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { GetInviteQuery } from '../impl/get-invite.query';

@QueryHandler(GetInviteQuery)
export class GetInviteHandler implements IQueryHandler<GetInviteQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: GetInviteQuery) {
    const invite = await this.prisma.inviteCode.findUnique({
      where: { code: query.code },
      include: { plan: true },
    });

    if (!invite) {
      throw new NotFoundException('Invite not found');
    }
    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new GoneException('Invite expired');
    }

    return invite;
  }
}
