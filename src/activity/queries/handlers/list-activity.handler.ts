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
    const filters = query.query;
    const createdAt =
      filters.from || filters.to
        ? {
            ...(filters.from ? { gte: new Date(filters.from) } : {}),
            ...(filters.to ? { lte: new Date(filters.to) } : {}),
          }
        : undefined;
    const where = {
      planId: query.planId,
      ...(filters.userId ? { userId: filters.userId } : {}),
      ...(createdAt ? { createdAt } : {}),
    };
    const [rows, totalCount] = await Promise.all([
      this.prisma.activity.findMany({
        where,
        include: { user: { select: safeUserSelect } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: takeForPage(filters),
        ...cursorArgs(filters),
      }),
      this.prisma.activity.count({ where }),
    ]);
    return paginateCursor(rows, filters.limit, totalCount);
  }
}
