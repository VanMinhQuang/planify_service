import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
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
    await this.membership.ensureCanViewPlan(query.planId, query.userId);
    return this.prisma.task.findMany({
      where: { planId: query.planId },
      orderBy: [{ isDone: 'asc' }, { createdAt: 'desc' }],
    });
  }
}
