import { Injectable } from '@nestjs/common';
import { MembershipService } from '../common/membership/membership.service';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class ActivityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
  ) {}

  async list(userId: string, planId: string) {
    await this.membership.ensureMember(planId, userId);
    return this.prisma.activity.findMany({
      where: { planId },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
