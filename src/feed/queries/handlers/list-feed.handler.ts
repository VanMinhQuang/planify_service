import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
  FriendshipStatus,
  PlanVisibility,
  UploadedFileKind,
} from '@prisma/client';
import {
  cursorArgs,
  paginateCursor,
  takeForPage,
} from '../../../common/pagination/pagination.dto';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ListFeedQuery } from '../impl/list-feed.query';

@QueryHandler(ListFeedQuery)
export class ListFeedHandler implements IQueryHandler<ListFeedQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: ListFeedQuery) {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        status: FriendshipStatus.ACCEPTED,
        OR: [{ requesterId: query.userId }, { addresseeId: query.userId }],
      },
      select: { requesterId: true, addresseeId: true },
    });
    const friendIds = friendships.map((friendship) =>
      friendship.requesterId === query.userId
        ? friendship.addresseeId
        : friendship.requesterId,
    );

    const where = {
      deletedAt: null,
      isArchived: false,
      isSharedToFeed: true,
      OR: [
        { ownerId: query.userId },
        { members: { some: { userId: query.userId } } },
        {
            ownerId: { in: friendIds },
            visibility: {
              in: [PlanVisibility.FRIENDS, PlanVisibility.PUBLIC],
            },
        },
      ],
    };
    const [rows, totalCount] = await Promise.all([
      this.prisma.plan.findMany({
        where,
        include: {
          owner: { select: safeUserSelect },
          members: { include: { user: { select: safeUserSelect } } },
          uploadedFiles: {
            where: { kind: UploadedFileKind.PLAN_COVER },
            orderBy: { createdAt: 'asc' },
          },
          likes: { where: { userId: query.userId }, select: { id: true } },
          _count: { select: { comments: true, likes: true } },
        },
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        take: takeForPage(query.pagination),
        ...cursorArgs(query.pagination),
      }),
      this.prisma.plan.count({ where }),
    ]);
    return paginateCursor(rows, query.pagination.limit, totalCount);
  }
}
