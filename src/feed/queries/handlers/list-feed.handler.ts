import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { FriendshipStatus } from '@prisma/client';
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

    const rows = await this.prisma.plan.findMany({
      where: {
        deletedAt: null,
        isArchived: false,
        isSharedToFeed: true,
        OR: [
          { ownerId: query.userId },
          { members: { some: { userId: query.userId } } },
          {
            ownerId: { in: friendIds },
            visibility: { in: ['FRIENDS', 'PUBLIC'] },
          },
        ],
      },
      include: {
        owner: { select: safeUserSelect },
        members: { include: { user: { select: safeUserSelect } } },
        likes: { where: { userId: query.userId }, select: { id: true } },
        _count: { select: { comments: true, likes: true } },
      },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      take: takeForPage(query.pagination),
      ...cursorArgs(query.pagination),
    });
    return paginateCursor(rows, query.pagination.limit);
  }
}
