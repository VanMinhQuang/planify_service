import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { GetPlanLikeSummaryQuery } from '../impl/get-plan-like-summary.query';

@QueryHandler(GetPlanLikeSummaryQuery)
export class GetPlanLikeSummaryHandler
  implements IQueryHandler<GetPlanLikeSummaryQuery>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
  ) {}

  async execute(query: GetPlanLikeSummaryQuery) {
    await this.membership.ensureCanViewPlan(query.planId, query.userId);
    const [likeCount, ownLike] = await Promise.all([
      this.prisma.planLike.count({ where: { planId: query.planId } }),
      this.prisma.planLike.findUnique({
        where: {
          planId_userId: {
            planId: query.planId,
            userId: query.userId,
          },
        },
      }),
    ]);

    return { likedByMe: Boolean(ownLike), likeCount };
  }
}
