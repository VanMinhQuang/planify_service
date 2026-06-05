import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
  cursorArgs,
  paginateCursor,
  takeForPage,
} from '../../../common/pagination/pagination.dto';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ListTasksQuery } from '../impl/list-tasks.query';

@QueryHandler(ListTasksQuery)
export class ListTasksHandler implements IQueryHandler<ListTasksQuery> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
  ) {}

  async execute(query: ListTasksQuery) {
    await this.membership.ensureMember(query.planId, query.userId);
    const where = { planId: query.planId };
    const [rows, totalCount] = await Promise.all([
      this.prisma.task.findMany({
        where,
        orderBy: [{ isDone: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
        take: takeForPage(query.pagination),
        ...cursorArgs(query.pagination),
      }),
      this.prisma.task.count({ where }),
    ]);
    return paginateCursor(rows, query.pagination.limit, totalCount);
  }
}
