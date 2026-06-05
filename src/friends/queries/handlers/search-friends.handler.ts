import { Friendship } from "@prisma/client";
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { safeUserSelect } from "../../../common/dto/user-response.dto";
import { PrismaService } from "../../../common/prisma/prisma.service";
import { SearchFriendsQuery } from "../impl/search-friends.query";

@QueryHandler(SearchFriendsQuery)
export class SearchFriendsHandler implements IQueryHandler<SearchFriendsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: SearchFriendsQuery) {
    const term = query.q?.trim();
    if (!term) {
      return [];
    }

    const users = await this.prisma.user.findMany({
      where: {
        id: { not: query.userId },
        OR: [
          { name: { contains: term, mode: "insensitive" } },
          { email: { contains: term, mode: "insensitive" } },
          { phone: { contains: term, mode: "insensitive" } },
        ],
      },
      select: safeUserSelect,
      take: 20,
      orderBy: { name: "asc" },
    });

    const userIds = users.map((user) => user.id);
    const friendships = userIds.length
      ? await this.prisma.friendship.findMany({
          where: {
            OR: [
              { requesterId: query.userId, addresseeId: { in: userIds } },
              { requesterId: { in: userIds }, addresseeId: query.userId },
            ],
          },
        })
      : [];

    const friendshipByUserId = new Map<string, Friendship>(
      friendships.map((friendship) => [
        friendship.requesterId === query.userId
          ? friendship.addresseeId
          : friendship.requesterId,
        friendship,
      ]),
    );

    return users.map((user) => {
      const friendship = friendshipByUserId.get(user.id) ?? null;
      return {
        user,
        friendship,
        friendshipStatus: friendship?.status ?? null,
        isOutgoingRequest: friendship
          ? friendship.requesterId === query.userId
          : false,
      };
    });
  }
}
