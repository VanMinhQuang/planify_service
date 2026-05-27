import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UploadedFileKind } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, IsUrl, Max } from 'class-validator';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { UploadsService } from './uploads.service';

class FirebasePathDto {
  @IsEnum(UploadedFileKind)
  kind!: UploadedFileKind;

  @IsOptional()
  @IsString()
  planId?: string;

  @IsString()
  fileName!: string;
}

class CompleteUploadDto {
  @IsEnum(UploadedFileKind)
  kind!: UploadedFileKind;

  @IsString()
  objectPath!: string;

  @IsUrl()
  publicUrl!: string;

  @IsOptional()
  @IsString()
  planId?: string;

  @IsOptional()
  @IsInt()
  @Max(5 * 1024 * 1024)
  sizeBytes?: number;
}

@UseGuards(JwtAuthGuard)
@Controller('uploads')
export class UploadsController {
  constructor(
    private readonly uploadsService: UploadsService,
    private readonly config: ConfigService,
  ) {}

  @Post('firebase-path')
  firebasePath(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: FirebasePathDto,
  ) {
    return this.uploadsService.firebasePath(user.sub, dto, {
      bucket: this.config.get<string>('FIREBASE_STORAGE_BUCKET') ?? '',
    });
  }

  @Post('complete')
  complete(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CompleteUploadDto,
  ) {
    return this.uploadsService.complete(user.sub, dto);
  }
}
