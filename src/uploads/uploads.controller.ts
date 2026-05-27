import {
  Body,
  Controller,
  ParseFilePipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadedFileKind } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Max,
} from 'class-validator';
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

class IisUploadDto {
  @IsEnum(UploadedFileKind)
  kind!: UploadedFileKind;

  @IsOptional()
  @IsString()
  planId?: string;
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

  @Post('iis')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  iisUpload(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: IisUploadDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [],
        fileIsRequired: true,
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.uploadsService.iisUpload(user.sub, dto, file, {
      uploadRoot:
        this.config.get<string>('IIS_UPLOAD_ROOT') ??
        'C:\\inetpub\\wwwroot\\planify_uploads',
      publicBaseUrl:
        this.config.get<string>('IIS_UPLOAD_PUBLIC_BASE_URL') ??
        'http://localhost/planify_uploads',
    });
  }
}
