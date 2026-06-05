import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ListMembersQuery } from '../impl/list-members.query';

@QueryHandler(ListMembersQuery)
export class ListMembersHandler implements IQueryHandler<ListMembersQuery> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
  ) {}

  async execute(query: ListMembersQuery) {
    await this.membership.ensureMember(query.planId, query.userId);
    return this.prisma.planMember.findMany({
      where: { planId: query.planId },
      include: { user: { select: safeUserSelect } },
      orderBy: { joinedAt: 'asc' },
    });
  }
}
