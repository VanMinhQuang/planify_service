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
      ...(filters.q
        ? {
            OR: [
              { topic: { contains: filters.q, mode: 'insensitive' as const } },
              {
                content: {
                  contains: filters.q,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.assignedTo ? { assignedTo: filters.assignedTo } : {}),
      ...(filters.taskId ? { taskId: filters.taskId } : {}),
      ...(filters.createdBy ? { createdBy: filters.createdBy } : {}),
      ...(createdAt ? { createdAt } : {}),
    };
    const [rows, totalCount] = await Promise.all([
      this.prisma.note.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: {
          creator: { select: safeUserSelect },
          assignee: { select: safeUserSelect },
          task: { select: { id: true, title: true } },
        },
        take: takeForPage(filters),
        ...cursorArgs(filters),
      }),
      this.prisma.note.count({ where }),
    ]);
    return paginateCursor(rows, filters.limit, totalCount);
  }
}
