import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { FriendshipStatus } from '@prisma/client';
import { safeUserSelect } from '../../../common/dto/user-response.dto';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { ListFriendsQuery } from '../impl/list-friends.query';

@QueryHandler(ListFriendsQuery)
export class ListFriendsHandler implements IQueryHandler<ListFriendsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  execute(query: ListFriendsQuery) {
    return this.prisma.friendship.findMany({
      where: {
        OR: [{ requesterId: query.userId }, { addresseeId: query.userId }],
      },
      include: {
        requester: { select: safeUserSelect },
        addressee: { select: safeUserSelect },
      },
      orderBy: [
        { status: 'asc' },
        { updatedAt: 'desc' },
      ],
    });
  }
}
