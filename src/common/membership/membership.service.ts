import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PlanMemberRole } from '@prisma/client';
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
}
