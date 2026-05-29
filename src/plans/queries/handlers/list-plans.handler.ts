import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ListPlansQuery } from '../impl/list-plans.query';

@QueryHandler(ListPlansQuery)
export class ListPlansHandler implements IQueryHandler<ListPlansQuery> {
  constructor(private readonly prisma: PrismaService) {}

  execute(query: ListPlansQuery) {
    const now = new Date();
    return this.prisma.plan.findMany({
      where: {
        deletedAt: null,
        category: query.filters.category,
        OR: [
          { ownerId: query.userId },
          { members: { some: { userId: query.userId } } },
        ],
        ...(query.filters.status === 'archived' ? { isArchived: true } : {}),
        ...(query.filters.status === 'upcoming'
          ? { isArchived: false, endDate: { gte: now } }
          : {}),
        ...(query.filters.status === 'past'
          ? { isArchived: false, endDate: { lt: now } }
          : {}),
      },
      orderBy: { startDate: 'asc' },
      include: { members: { include: { user: { select: safeUserSelect } } } },
    });
  }
}
