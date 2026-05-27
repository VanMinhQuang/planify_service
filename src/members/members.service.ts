import { BadRequestException, Injectable } from '@nestjs/common';
import { safeUserSelect } from '../common/dto/user-response.dto';
import { MembershipService } from '../common/membership/membership.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';

@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly realtime: RealtimeService,
  ) {}

  async list(userId: string, planId: string) {
    await this.membership.ensureMember(planId, userId);
    return this.prisma.planMember.findMany({
      where: { planId },
      include: { user: { select: safeUserSelect } },
      orderBy: { joinedAt: 'asc' },
    });
  }

  async remove(ownerId: string, planId: string, memberUserId: string) {
    const plan = await this.membership.ensureOwner(planId, ownerId);
    if (plan.ownerId === memberUserId) {
      throw new BadRequestException('The plan owner cannot be removed');
    }

    await this.prisma.planMember.delete({
      where: { planId_userId: { planId, userId: memberUserId } },
    });
    const activity = await this.prisma.activity.create({
      data: {
        planId,
        userId: ownerId,
        action: 'removed member',
        targetTitle: memberUserId,
      },
    });
    this.realtime.emitToPlan(planId, 'member:removed', {
      planId,
      userId: memberUserId,
    });
    this.realtime.emitToPlan(planId, 'activity:created', activity);
    return { ok: true };
  }

  async leave(userId: string, planId: string) {
    const plan = await this.membership.ensureMember(planId, userId);
    if (plan.ownerId === userId) {
      throw new BadRequestException('Owner must transfer ownership before leaving');
    }

    await this.prisma.planMember.delete({
      where: { planId_userId: { planId, userId } },
    });
    const activity = await this.prisma.activity.create({
      data: { planId, userId, action: 'left plan' },
    });
    this.realtime.emitToPlan(planId, 'member:removed', { planId, userId });
    this.realtime.emitToPlan(planId, 'activity:created', activity);
    return { ok: true };
  }
}
