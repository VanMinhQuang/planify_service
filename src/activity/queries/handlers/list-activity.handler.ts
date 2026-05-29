import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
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
    await this.membership.ensureCanViewPlan(query.planId, query.userId);
    return this.prisma.activity.findMany({
      where: { planId: query.planId },
      include: { user: { select: safeUserSelect } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
