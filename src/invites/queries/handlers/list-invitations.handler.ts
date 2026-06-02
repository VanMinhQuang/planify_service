import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
  cursorArgs,
  paginateCursor,
  takeForPage,
} from '../../../common/pagination/pagination.dto';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ListInvitationsQuery } from '../impl/list-invitations.query';

@QueryHandler(ListInvitationsQuery)
export class ListInvitationsHandler
  implements IQueryHandler<ListInvitationsQuery>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: ListInvitationsQuery) {
    const where = { inviteeId: query.userId };
    const [rows, totalCount] = await Promise.all([
      this.prisma.inviteCode.findMany({
        where,
        include: {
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
          creator: { select: { id: true, name: true, avatarUrl: true } },
          invitee: { select: { id: true, name: true, avatarUrl: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: takeForPage(query.pagination),
        ...cursorArgs(query.pagination),
      }),
      this.prisma.inviteCode.count({ where }),
    ]);

    return paginateCursor(rows, query.pagination.limit, totalCount);
  }
}
