import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
  cursorArgs,
  paginateCursor,
  takeForPage,
} from '../../../common/pagination/pagination.dto';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ListActivityQuery } from '../impl/list-activity.query';

@QueryHandler(ListActivityQuery)
export class ListActivityHandler implements IQueryHandler<ListActivityQuery> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
  ) {}

  async execute(query: ListActivityQuery) {
    await this.membership.ensureMember(query.planId, query.userId);
    const rows = await this.prisma.activity.findMany({
      where: { planId: query.planId },
      include: { user: { select: safeUserSelect } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: takeForPage(query.pagination),
      ...cursorArgs(query.pagination),
    });
    return paginateCursor(rows, query.pagination.limit);
  }
}
