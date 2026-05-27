import { BadRequestException, Injectable } from '@nestjs/common';
import { UploadedFileKind } from '@prisma/client';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { MembershipService } from '../common/membership/membership.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';

@Injectable()
export class UploadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly realtime: RealtimeService,
  ) {}

  async firebasePath(
    userId: string,
    input: { kind: UploadedFileKind; planId?: string; fileName: string },
    config: { bucket: string },
  ) {
    if (input.kind === UploadedFileKind.PLAN_COVER) {
      if (!input.planId) {
        throw new BadRequestException('planId is required for plan covers');
      }
      await this.membership.ensureMember(input.planId, userId);
    }

    const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectPath =
      input.kind === UploadedFileKind.AVATAR
        ? `users/${userId}/avatar/${randomUUID()}-${safeName}`
        : `plans/${input.planId}/cover/${randomUUID()}-${safeName}`;

    return {
      bucket: config.bucket,
      objectPath,
      maxSizeBytes: 5 * 1024 * 1024,
    };
  }

  async complete(
    userId: string,
    input: {
      kind: UploadedFileKind;
      objectPath: string;
      publicUrl: string;
      planId?: string;
      sizeBytes?: number;
    },
  ) {
    if (input.sizeBytes && input.sizeBytes > 5 * 1024 * 1024) {
      throw new BadRequestException('Uploads must be 5MB or smaller');
    }

    if (input.kind === UploadedFileKind.PLAN_COVER) {
      if (!input.planId) {
        throw new BadRequestException('planId is required for plan covers');
      }
      await this.membership.ensureMember(input.planId, userId);
    }

    return this.recordUpload(userId, input);
  }

  async iisUpload(
    userId: string,
    input: { kind: UploadedFileKind; planId?: string },
    file: Express.Multer.File,
    config: { uploadRoot: string; publicBaseUrl: string },
  ) {
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('Uploads must be 5MB or smaller');
    }

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image uploads are supported');
    }

    if (input.kind === UploadedFileKind.PLAN_COVER) {
      if (!input.planId) {
        throw new BadRequestException('planId is required for plan covers');
      }
      await this.membership.ensureMember(input.planId, userId);
    }

    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectPath =
      input.kind === UploadedFileKind.AVATAR
        ? `users/${userId}/avatar/${randomUUID()}-${safeName}`
        : `plans/${input.planId}/cover/${randomUUID()}-${safeName}`;
    const fullPath = join(config.uploadRoot, ...objectPath.split('/'));

    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, file.buffer);

    const publicUrl = `${config.publicBaseUrl.replace(/\/$/, '')}/${objectPath}`;
    return this.recordUpload(userId, {
      kind: input.kind,
      planId: input.planId,
      objectPath,
      publicUrl,
      sizeBytes: file.size,
    });
  }

  private async recordUpload(
    userId: string,
    input: {
      kind: UploadedFileKind;
      objectPath: string;
      publicUrl: string;
      planId?: string;
      sizeBytes?: number;
    },
  ) {
    const uploadedFile = await this.prisma.uploadedFile.create({
      data: {
        userId,
        planId: input.planId,
        kind: input.kind,
        objectPath: input.objectPath,
        publicUrl: input.publicUrl,
        sizeBytes: input.sizeBytes,
      },
    });

    if (input.kind === UploadedFileKind.AVATAR) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { avatarUrl: input.publicUrl },
      });
    }

    if (input.kind === UploadedFileKind.PLAN_COVER && input.planId) {
      const plan = await this.prisma.plan.update({
        where: { id: input.planId },
        data: { coverImageUrl: input.publicUrl },
      });
      this.realtime.emitToPlan(input.planId, 'plan:updated', plan);
    }

    return uploadedFile;
  }
}
