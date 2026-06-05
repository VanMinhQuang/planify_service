import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
  cursorArgs,
  paginateCursor,
  takeForPage,
} from '../../../common/pagination/pagination.dto';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ListPlanCommentsQuery } from '../impl/list-plan-comments.query';

@QueryHandler(ListPlanCommentsQuery)
export class ListPlanCommentsHandler
  implements IQueryHandler<ListPlanCommentsQuery>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
  ) {}

  async execute(query: ListPlanCommentsQuery) {
    await this.membership.ensureCanViewPlan(query.planId, query.userId);
    const where = { planId: query.planId, parentId: null };
    const [rows, totalCount] = await Promise.all([
      this.prisma.planComment.findMany({
        where,
        include: {
          user: { select: safeUserSelect },
          likes: { where: { userId: query.userId }, select: { id: true } },
          replies: {
            include: {
              user: { select: safeUserSelect },
              likes: { where: { userId: query.userId }, select: { id: true } },
              _count: { select: { likes: true, replies: true } },
            },
            orderBy: { createdAt: 'asc' },
          },
          _count: { select: { likes: true, replies: true } },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: takeForPage(query.pagination),
        ...cursorArgs(query.pagination),
      }),
      this.prisma.planComment.count({ where }),
    ]);
    return paginateCursor(rows, query.pagination.limit, totalCount);
  }
}
