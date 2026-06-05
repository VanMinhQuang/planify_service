import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FriendshipStatus, PlanMemberRole, PlanVisibility } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MembershipService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureMember(planId: string, userId: string) {
    const plan = await this.prisma.plan.findFirst({
      where: {
        id: planId,
        deletedAt: null,
        OR: [{ ownerId: userId }, { members: { some: { userId } } }],
      },
    });

    if (!plan) {
      throw new NotFoundException('Plan not found');
    }

    return plan;
  }

  async ensureCanViewPlan(planId: string, userId: string) {
    const plan = await this.prisma.plan.findFirst({
      where: { id: planId, deletedAt: null },
      include: {
        members: { where: { userId }, select: { role: true } },
      },
    });

    if (!plan) {
      throw new NotFoundException('Plan not found');
    }

    if (plan.ownerId === userId || plan.members.length > 0) {
      return plan;
    }

    if (plan.visibility === PlanVisibility.PUBLIC) {
      return plan;
    }

    if (plan.visibility === PlanVisibility.FRIENDS) {
      const isFriend = await this.areFriends(plan.ownerId, userId);
      if (isFriend) {
        return plan;
      }
    }

    throw new ForbiddenException('You cannot view this plan');
  }

  async ensureCanEditPlan(planId: string, userId: string) {
    const member = await this.prisma.planMember.findFirst({
      where: {
        planId,
        userId,
        plan: { deletedAt: null },
      },
      include: { plan: true },
    });

    if (!member) {
      throw new NotFoundException('Plan not found');
    }

    if (
      member.plan.ownerId !== userId &&
      member.role !== PlanMemberRole.OWNER &&
      member.role !== PlanMemberRole.EDITOR
    ) {
      throw new ForbiddenException('Only editors can change this plan');
    }

    return member.plan;
  }

  async ensureOwner(planId: string, userId: string) {
    const plan = await this.prisma.plan.findFirst({
      where: { id: planId, ownerId: userId, deletedAt: null },
    });


    if (!plan) {
      throw new ForbiddenException('Only the plan owner can do this');
    }

    return plan;
  }

  async ensureUserInPlan(planId: string, userId: string) {
    const count = await this.prisma.planMember.count({
      where: { planId, userId },
    });

    if (count === 0) {
      throw new ForbiddenException('User is not a plan member');
    }
  }

  async countMembers(planId: string) {
    return this.prisma.planMember.count({ where: { planId } });
  }

  ownerMembership(planId: string, userId: string) {
    return this.prisma.planMember.create({
      data: { planId, userId, role: PlanMemberRole.OWNER },
    });
  }

  async areFriends(firstUserId: string, secondUserId: string) {
    const count = await this.prisma.friendship.count({
      where: {
        status: FriendshipStatus.ACCEPTED,
        OR: [
          { requesterId: firstUserId, addresseeId: secondUserId },
          { requesterId: secondUserId, addresseeId: firstUserId },
        ],
      },
    });
    return count > 0;
  }
}
