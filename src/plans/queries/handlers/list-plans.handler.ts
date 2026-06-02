import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UploadedFileKind } from '@prisma/client';
import {
  cursorArgs,
  paginateCursor,
  takeForPage,
} from '../../../common/pagination/pagination.dto';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ListPlansQuery } from '../impl/list-plans.query';

@QueryHandler(ListPlansQuery)
export class ListPlansHandler implements IQueryHandler<ListPlansQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: ListPlansQuery) {
    const now = new Date();
    const where = {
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
    };
    const [rows, totalCount] = await Promise.all([
      this.prisma.plan.findMany({
        where,
        orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
        include: {
          members: { include: { user: { select: safeUserSelect } } },
          uploadedFiles: {
            where: { kind: UploadedFileKind.PLAN_COVER },
            orderBy: { createdAt: 'asc' },
          },
        },
        take: takeForPage(query.pagination),
        ...cursorArgs(query.pagination),
      }),
      this.prisma.plan.count({ where }),
    ]);
    return paginateCursor(rows, query.pagination.limit, totalCount);
  }
}
