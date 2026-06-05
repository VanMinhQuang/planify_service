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
    const where = { userId };
    const [rows, totalCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: takeForPage(pagination),
        ...cursorArgs(pagination),
      }),
      this.prisma.notification.count({ where }),
    ]);
    return paginateCursor(rows, pagination.limit, totalCount);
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
    this.logger.log(
      `Saving device token for user=${userId} platform=${input.platform} token=${this.maskToken(
        input.token,
      )}`,
    );
    return this.prisma.deviceToken.upsert({
      where: { token: input.token },
      update: { userId, platform: input.platform },
      create: { userId, token: input.token, platform: input.platform },
    });
  }

  async createPlanInvitation(input: {
    userId: string;
    actorName: string;
    planId: string;
    planTitle: string;
    inviteId: string;
    code: string;
  }) {
    const [preference, devices] = await Promise.all([
      this.prisma.notificationPreference.findUnique({
        where: { userId: input.userId },
      }),
      this.prisma.deviceToken.findMany({
        where: { userId: input.userId },
        select: { token: true },
      }),
    ]);

    if (preference?.collaborationAlerts === false) {
      this.logger.log(
        `Skipped plan invitation notification for user=${input.userId}: collaboration alerts disabled`,
      );
      return null;
    }

    const title = 'Plan invitation';
    const body = `${input.actorName} invited you to ${input.planTitle}`;
    const data = {
      type: 'PLAN_INVITATION',
      inviteId: input.inviteId,
      planId: input.planId,
      code: input.code,
    };

    const notification = await this.prisma.notification.create({
      data: {
        userId: input.userId,
        title,
        body,
        data,
      },
    });

    this.logger.log(
      `Created plan invitation notification id=${notification.id} user=${input.userId} invite=${input.inviteId} devices=${devices.length}`,
    );

    await this.sendPush(
      devices.map((device) => device.token),
      title,
      body,
      data,
    );

    return notification;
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

        const notification = await this.prisma.notification.create({
          data: {
            userId: member.userId,
            title: 'Plan reminder',
            body: `${plan.title} starts soon`,
            data: { planId: plan.id },
          },
        });

        this.logger.log(
          `Created plan reminder notification id=${notification.id} user=${member.userId} plan=${plan.id} devices=${member.user.deviceTokens.length}`,
        );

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
    if (tokens.length === 0) {
      this.logger.log(`Skipped FCM send title="${title}": no device tokens`);
      return;
    }

    if (!this.firebase.isConfigured()) {
      this.logger.warn(
        `Skipped FCM send title="${title}" tokens=${tokens.length}: Firebase admin is not configured`,
      );
      return;
    }

    try {
      this.logger.log(
        `Sending FCM title="${title}" tokens=${tokens.length} sampleTokens=${tokens
          .slice(0, 3)
          .map((token) => this.maskToken(token))
          .join(',')} data=${JSON.stringify(data)}`,
      );

      const response = await this.firebase.messaging().sendEachForMulticast({
        tokens,
        notification: { title, body },
        data,
      });

      this.logger.log(
        `FCM send complete title="${title}" success=${response.successCount} failure=${response.failureCount}`,
      );

      response.responses.forEach((result, index) => {
        if (result.error) {
          this.logger.warn(
            `FCM token failed token=${this.maskToken(tokens[index])} code=${
              result.error.code
            } message=${result.error.message}`,
          );
        }
      });
    } catch (error) {
      this.logger.warn(`Failed to send push: ${String(error)}`);
    }
  }

  private maskToken(token: string) {
    if (token.length <= 12) {
      return `${token.slice(0, 4)}...`;
    }
    return `${token.slice(0, 6)}...${token.slice(-4)}`;
  }
}
