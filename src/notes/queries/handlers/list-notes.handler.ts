import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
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
    await this.membership.ensureCanViewPlan(query.planId, query.userId);
    return this.prisma.note.findMany({
      where: { planId: query.planId },
      orderBy: { createdAt: 'desc' },
      include: { creator: { select: safeUserSelect } },
    });
  }
}
