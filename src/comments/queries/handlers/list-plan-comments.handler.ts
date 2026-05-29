import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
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
    return this.prisma.planComment.findMany({
      where: { planId: query.planId },
      include: { user: { select: safeUserSelect } },
      orderBy: { createdAt: 'asc' },
    });
  }
}
