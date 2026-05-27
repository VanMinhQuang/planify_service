import {
  BadRequestException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PlanMemberRole } from '@prisma/client';
import { randomBytes } from 'crypto';
import { MembershipService } from '../common/membership/membership.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';

@Injectable()
export class InvitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly realtime: RealtimeService,
    private readonly config: ConfigService,
  ) {}

  async create(userId: string, planId: string) {
    await this.membership.ensureOwner(planId, userId);
    const code = randomBytes(9).toString('base64url');
    const invite = await this.prisma.inviteCode.create({
      data: {
        code,
        planId,
        createdBy: userId,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      },
    });

    return {
      ...invite,
      url: `${this.config.get<string>('APP_DEEP_LINK_BASE')}/${code}`,
    };
  }

  async get(code: string) {
    const invite = await this.prisma.inviteCode.findUnique({
      where: { code },
      include: { plan: true },
    });

    if (!invite) {
      throw new NotFoundException('Invite not found');
    }
    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new GoneException('Invite expired');
    }

    return invite;
  }

  async join(userId: string, code: string) {
    const invite = await this.get(code);
    const memberCount = await this.membership.countMembers(invite.planId);
    if (memberCount >= 20) {
      throw new BadRequestException('Plan member limit reached');
    }

    const membership = await this.prisma.planMember.upsert({
      where: { planId_userId: { planId: invite.planId, userId } },
      update: {},
      create: {
        planId: invite.planId,
        userId,
        role: PlanMemberRole.MEMBER,
      },
    });
    const activity = await this.prisma.activity.create({
      data: { planId: invite.planId, userId, action: 'joined plan' },
    });

    this.realtime.emitToPlan(invite.planId, 'member:joined', membership);
    this.realtime.emitToPlan(invite.planId, 'activity:created', activity);
    return membership;
  }
}
