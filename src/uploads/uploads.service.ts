import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { BadRequestException, Injectable } from '@nestjs/common';
import { EventBus } from '@nestjs/cqrs';
import { UploadedFile, UploadedFileKind } from '@prisma/client';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { RealtimePlanEvent } from '../common/events/impl/realtime-plan.event';
import { MembershipService } from '../common/membership/membership.service';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class UploadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly eventBus: EventBus,
  ) {}

  async r2Upload(
    userId: string,
    input: { kind: UploadedFileKind; planId?: string },
    file: Express.Multer.File,
    config: {
      accountId: string;
      accessKeyId: string;
      secretAccessKey: string;
      bucket: string;
      publicBaseUrl: string;
      endpoint?: string;
    },
    options: { setAsCover?: boolean } = {},
  ) {
    this.assertImageUpload(file);
    await this.ensureUploadPermission(userId, input);

    if (
      !config.accountId ||
      !config.accessKeyId ||
      !config.secretAccessKey ||
      !config.bucket ||
      !config.publicBaseUrl
    ) {
      throw new BadRequestException('R2 storage is not configured');
    }

    const objectPath = this.buildObjectPath(userId, input, file.originalname);
    const client = new S3Client({
      region: 'auto',
      endpoint:
        config.endpoint ??
        `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      forcePathStyle: true,
    });

    await client.send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: objectPath,
        Body: file.buffer,
        ContentType: file.mimetype,
        ContentLength: file.size,
        CacheControl: 'public, max-age=31536000',
      }),
    );

    const publicUrl = `${config.publicBaseUrl.replace(/\/$/, '')}/${objectPath}`;
    return this.recordUpload(
      userId,
      {
      kind: input.kind,
      planId: input.planId,
      objectPath,
      publicUrl,
      sizeBytes: file.size,
      },
      options,
    );
  }

  async r2UploadMany(
    userId: string,
    input: { kind: UploadedFileKind; planId?: string },
    files: Express.Multer.File[],
    config: {
      accountId: string;
      accessKeyId: string;
      secretAccessKey: string;
      bucket: string;
      publicBaseUrl: string;
      endpoint?: string;
    },
  ) {
    this.assertPlanImageBatch(input, files);
    const uploadedFiles: UploadedFile[] = [];
    for (const [index, file] of files.entries()) {
      uploadedFiles.push(
        await this.r2Upload(userId, input, file, config, {
          setAsCover: index === 0,
        }),
      );
    }
    return { files: uploadedFiles };
  }

  async iisUpload(
    userId: string,
    input: { kind: UploadedFileKind; planId?: string },
    file: Express.Multer.File,
    config: { uploadRoot: string; publicBaseUrl: string },
    options: { setAsCover?: boolean } = {},
  ) {
    this.assertImageUpload(file);
    await this.ensureUploadPermission(userId, input);

    const objectPath = this.buildObjectPath(userId, input, file.originalname);
    const fullPath = join(config.uploadRoot, ...objectPath.split('/'));

    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, file.buffer);

    const publicUrl = `${config.publicBaseUrl.replace(/\/$/, '')}/${objectPath}`;
    return this.recordUpload(
      userId,
      {
        kind: input.kind,
        planId: input.planId,
        objectPath,
        publicUrl,
        sizeBytes: file.size,
      },
      options,
    );
  }

  async iisUploadMany(
    userId: string,
    input: { kind: UploadedFileKind; planId?: string },
    files: Express.Multer.File[],
    config: { uploadRoot: string; publicBaseUrl: string },
  ) {
    this.assertPlanImageBatch(input, files);
    const uploadedFiles: UploadedFile[] = [];
    for (const [index, file] of files.entries()) {
      uploadedFiles.push(
        await this.iisUpload(userId, input, file, config, {
          setAsCover: index === 0,
        }),
      );
    }
    return { files: uploadedFiles };
  }

  private assertPlanImageBatch(
    input: { kind: UploadedFileKind; planId?: string },
    files: Express.Multer.File[],
  ) {
    if (input.kind !== UploadedFileKind.PLAN_COVER) {
      throw new BadRequestException('Multiple upload supports plan images only');
    }
    if (!files.length) {
      throw new BadRequestException('At least one image is required');
    }
    if (files.length > 10) {
      throw new BadRequestException('Upload up to 10 images at a time');
    }
  }

  private assertImageUpload(file: Express.Multer.File) {
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('Uploads must be 5MB or smaller');
    }

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image uploads are supported');
    }
  }

  private async ensureUploadPermission(
    userId: string,
    input: { kind: UploadedFileKind; planId?: string },
  ) {
    if (input.kind !== UploadedFileKind.PLAN_COVER) {
      return;
    }

    if (!input.planId) {
      throw new BadRequestException('planId is required for plan covers');
    }

    await this.membership.ensureMember(input.planId, userId);
  }

  private buildObjectPath(
    userId: string,
    input: { kind: UploadedFileKind; planId?: string },
    fileName: string,
  ) {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return input.kind === UploadedFileKind.AVATAR
      ? `users/${userId}/avatar/${randomUUID()}-${safeName}`
      : `plans/${input.planId}/cover/${randomUUID()}-${safeName}`;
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
    options: { setAsCover?: boolean } = {},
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

    if (
      input.kind === UploadedFileKind.PLAN_COVER &&
      input.planId &&
      options.setAsCover !== false
    ) {
      const plan = await this.prisma.plan.update({
        where: { id: input.planId },
        data: { coverImageUrl: input.publicUrl },
      });
      this.eventBus.publish(
        new RealtimePlanEvent(input.planId, 'plan:updated', plan),
      );
    }

    return uploadedFile;
  }
}
