import { Injectable, NotFoundException } from '@nestjs/common';
import {
  FriendshipStatus,
  PlanVisibility,
  UploadedFileKind,
} from '@prisma/client';
import { safeUserSelect, UserResponseDto } from '../common/dto/user-response.dto';
import { PrismaService } from '../common/prisma/prisma.service';

type UpdateMeInput = {
  name?: string;
  avatarUrl?: string;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        ...safeUserSelect,
        notificationPreferences: true,
      },
    });
    return user;
  }

  async updateMe(userId: string, input: UpdateMeInput) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: input,
      select: safeUserSelect,
    });
    return UserResponseDto.from(user);
  }

  async searchUsers(viewerId: string, q: string) {
    const term = q?.trim();
    if (!term) {
      return [];
    }

    return this.prisma.user.findMany({
      where: {
        id: { not: viewerId },
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { email: { contains: term, mode: 'insensitive' } },
          { phone: { contains: term, mode: 'insensitive' } },
        ],
      },
      select: safeUserSelect,
      take: 20,
      orderBy: { name: 'asc' },
    });
  }

  async getProfile(viewerId: string, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: safeUserSelect,
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const friendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId: viewerId, addresseeId: userId },
          { requesterId: userId, addresseeId: viewerId },
        ],
      },
    });
    const isSelf = viewerId === userId;
    const isFriend = friendship?.status === FriendshipStatus.ACCEPTED;
    const visibilityFilters = [
      { visibility: PlanVisibility.PUBLIC },
      ...(isFriend ? [{ visibility: PlanVisibility.FRIENDS }] : []),
    ];

    const visiblePlans = await this.prisma.plan.findMany({
      where: {
        ownerId: userId,
        deletedAt: null,
        isArchived: false,
        isSharedToFeed: true,
        ...(isSelf ? {} : { OR: visibilityFilters }),
      },
      include: {
        uploadedFiles: {
          where: { kind: UploadedFileKind.PLAN_COVER },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { comments: true, likes: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 30,
    });

    return {
      user,
      friendship,
      plans: visiblePlans,
    };
  }
}
