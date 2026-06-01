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
    const visiblePlan = await this.membership.ensureCanViewPlan(
      query.planId,
      query.userId,
    );
    const isMember =
      visiblePlan.ownerId === query.userId || visiblePlan.members.length > 0;

    const plan = await this.prisma.plan.findUniqueOrThrow({
      where: { id: query.planId },
      include: {
        ...(isMember
          ? {
              members: { include: { user: { select: safeUserSelect } } },
              tasks: true,
              notes: true,
              activities: { orderBy: { createdAt: 'desc' as const }, take: 30 },
            }
          : {}),
        likes: { where: { userId: query.userId }, select: { id: true } },
        _count: { select: { comments: true, likes: true } },
      },
    });

    return isMember
      ? plan
      : { ...plan, members: [], tasks: [], notes: [], activities: [] };
  }
}
