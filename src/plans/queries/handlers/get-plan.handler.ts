import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { GetPlanQuery } from '../impl/get-plan.query';

@QueryHandler(GetPlanQuery)
export class GetPlanHandler implements IQueryHandler<GetPlanQuery> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
  ) {}

  async execute(query: GetPlanQuery) {
    await this.membership.ensureCanViewPlan(query.planId, query.userId);
    return this.prisma.plan.findUniqueOrThrow({
      where: { id: query.planId },
      include: {
        members: { include: { user: { select: safeUserSelect } } },
        tasks: true,
        notes: true,
        likes: { where: { userId: query.userId }, select: { id: true } },
        _count: { select: { comments: true, likes: true } },
        activities: { orderBy: { createdAt: 'desc' }, take: 30 },
      },
    });
  }
}
