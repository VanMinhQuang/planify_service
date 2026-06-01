import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { FirebaseAdminService } from '../common/firebase/firebase-admin.service';
import {
  cursorArgs,
  paginateCursor,
  PaginationQueryDto,
  takeForPage,
} from '../common/pagination/pagination.dto';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly firebase: FirebaseAdminService,
  ) {}

  async list(userId: string, pagination: PaginationQueryDto) {
    const rows = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: takeForPage(pagination),
      ...cursorArgs(pagination),
    });
    return paginateCursor(rows, pagination.limit);
  }

  markRead(userId: string, notificationId: string) {
    return this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { readAt: new Date() },
    });
  }

  preferences(userId: string) {
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
  }

  updatePreferences(
    userId: string,
    input: { planReminders?: boolean; collaborationAlerts?: boolean },
  ) {
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      update: input,
      create: { userId, ...input },
    });
  }

  saveDeviceToken(
    userId: string,
    input: { token: string; platform: string },
  ) {
    return this.prisma.deviceToken.upsert({
      where: { token: input.token },
      update: { userId, platform: input.platform },
      create: { userId, token: input.token, platform: input.platform },
    });
  }

  @Cron('0 * * * *')
  async sendPlanReminders() {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 1000 * 60 * 60 * 24);
    const plans = await this.prisma.plan.findMany({
      where: {
        deletedAt: null,
        isArchived: false,
        reminderSentAt: null,
        startDate: { gte: now, lte: in24Hours },
      },
      include: {
        members: {
          include: {
            user: {
              include: {
                deviceTokens: true,
                notificationPreferences: true,
              },
            },
          },
        },
      },
    });

    for (const plan of plans) {
      for (const member of plan.members) {
        if (member.user.notificationPreferences?.planReminders === false) {
          continue;
        }

        await this.prisma.notification.create({
          data: {
            userId: member.userId,
            title: 'Plan reminder',
            body: `${plan.title} starts soon`,
            data: { planId: plan.id },
          },
        });

        await this.sendPush(
          member.user.deviceTokens.map((device) => device.token),
          'Plan reminder',
          `${plan.title} starts soon`,
          { planId: plan.id },
        );
      }

      await this.prisma.plan.update({
        where: { id: plan.id },
        data: { reminderSentAt: new Date() },
      });
    }
  }

  private async sendPush(
    tokens: string[],
    title: string,
    body: string,
    data: Record<string, string>,
  ) {
    if (tokens.length === 0 || !this.firebase.isConfigured()) {
      return;
    }

    try {
      await this.firebase.messaging().sendEachForMulticast({
        tokens,
        notification: { title, body },
        data,
      });
    } catch (error) {
      this.logger.warn(`Failed to send push: ${String(error)}`);
    }
  }
}
