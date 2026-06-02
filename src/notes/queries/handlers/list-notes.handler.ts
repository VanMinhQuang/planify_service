import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
  cursorArgs,
  paginateCursor,
  takeForPage,
} from '../../../common/pagination/pagination.dto';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ListNotesQuery } from '../impl/list-notes.query';

@QueryHandler(ListNotesQuery)
export class ListNotesHandler implements IQueryHandler<ListNotesQuery> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
  ) {}

  async execute(query: ListNotesQuery) {
    await this.membership.ensureMember(query.planId, query.userId);
    const where = { planId: query.planId };
    const [rows, totalCount] = await Promise.all([
      this.prisma.note.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: { creator: { select: safeUserSelect } },
        take: takeForPage(query.pagination),
        ...cursorArgs(query.pagination),
      }),
      this.prisma.note.count({ where }),
    ]);
    return paginateCursor(rows, query.pagination.limit, totalCount);
  }
}
