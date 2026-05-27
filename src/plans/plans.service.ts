import { BadRequestException, Injectable } from '@nestjs/common';
import { PlanCategory, PlanMemberRole } from '@prisma/client';
import { safeUserSelect } from '../common/dto/user-response.dto';
import { MembershipService } from '../common/membership/membership.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';

type PlanInput = {
  title: string;
  description?: string;
  category: PlanCategory;
  coverImageUrl?: string;
  startDate: string;
  endDate: string;
};

type PlanUpdate = Partial<PlanInput> & {
  isArchived?: boolean;
};

@Injectable()
export class PlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly realtime: RealtimeService,
  ) {}

  list(
    userId: string,
    filters: { status?: 'upcoming' | 'past' | 'archived'; category?: PlanCategory },
  ) {
    const now = new Date();
    return this.prisma.plan.findMany({
      where: {
        deletedAt: null,
        category: filters.category,
        OR: [{ ownerId: userId }, { members: { some: { userId } } }],
        ...(filters.status === 'archived' ? { isArchived: true } : {}),
        ...(filters.status === 'upcoming'
          ? { isArchived: false, endDate: { gte: now } }
          : {}),
        ...(filters.status === 'past'
          ? { isArchived: false, endDate: { lt: now } }
          : {}),
      },
      orderBy: { startDate: 'asc' },
      include: { members: { include: { user: { select: safeUserSelect } } } },
    });
  }

  async create(userId: string, input: PlanInput) {
    this.assertDateRange(input.startDate, input.endDate);
    const plan = await this.prisma.$transaction(async (tx) => {
      const created = await tx.plan.create({
        data: {
          title: input.title,
          description: input.description,
          category: input.category,
          coverImageUrl: input.coverImageUrl,
          startDate: new Date(input.startDate),
          endDate: new Date(input.endDate),
          ownerId: userId,
        },
      });
      await tx.planMember.create({
        data: { planId: created.id, userId, role: PlanMemberRole.OWNER },
      });
      await tx.activity.create({
        data: {
          planId: created.id,
          userId,
          action: 'created plan',
          targetTitle: created.title,
        },
      });
      return created;
    });

    this.realtime.emitToPlan(plan.id, 'plan:updated', plan);
    return plan;
  }

  async get(userId: string, planId: string) {
    await this.membership.ensureMember(planId, userId);
    return this.prisma.plan.findUniqueOrThrow({
      where: { id: planId },
      include: {
        members: { include: { user: { select: safeUserSelect } } },
        tasks: true,
        notes: true,
        activities: { orderBy: { createdAt: 'desc' }, take: 30 },
      },
    });
  }

  async update(userId: string, planId: string, input: PlanUpdate) {
    await this.membership.ensureOwner(planId, userId);
    if (input.startDate && input.endDate) {
      this.assertDateRange(input.startDate, input.endDate);
    }

    const plan = await this.prisma.plan.update({
      where: { id: planId },
      data: {
        ...input,
        startDate: input.startDate ? new Date(input.startDate) : undefined,
        endDate: input.endDate ? new Date(input.endDate) : undefined,
      },
    });
    await this.createActivity(planId, userId, 'updated plan', plan.title);
    this.realtime.emitToPlan(planId, 'plan:updated', plan);
    return plan;
  }

  async delete(userId: string, planId: string) {
    await this.membership.ensureOwner(planId, userId);
    const plan = await this.prisma.plan.update({
      where: { id: planId },
      data: { deletedAt: new Date() },
    });
    this.realtime.emitToPlan(planId, 'plan:updated', plan);
    return { ok: true };
  }

  async setArchive(userId: string, planId: string, isArchived: boolean) {
    await this.membership.ensureOwner(planId, userId);
    const plan = await this.prisma.plan.update({
      where: { id: planId },
      data: { isArchived },
    });
    await this.createActivity(
      planId,
      userId,
      isArchived ? 'archived plan' : 'restored plan',
      plan.title,
    );
    this.realtime.emitToPlan(planId, 'plan:updated', plan);
    return plan;
  }

  private async createActivity(
    planId: string,
    userId: string,
    action: string,
    targetTitle?: string,
  ) {
    const activity = await this.prisma.activity.create({
      data: { planId, userId, action, targetTitle },
    });
    this.realtime.emitToPlan(planId, 'activity:created', activity);
  }

  private assertDateRange(startDate: string, endDate: string) {
    if (new Date(startDate) > new Date(endDate)) {
      throw new BadRequestException('startDate must be before endDate');
    }
  }
}
