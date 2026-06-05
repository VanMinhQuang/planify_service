import {
  Body,
  Controller,
  ParseFilePipe,
  Post,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { UploadedFileKind } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { UploadsService } from './uploads.service';

class UploadFileDto {
  @IsEnum(UploadedFileKind)
  kind!: UploadedFileKind;

  @IsOptional()
  @IsString()
  planId?: string;
}

@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(
    private readonly uploadsService: UploadsService,
    private readonly config: ConfigService,
  ) {}

  @Post('r2')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'kind'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        kind: {
          type: 'string',
          enum: Object.values(UploadedFileKind),
          example: UploadedFileKind.PLAN_COVER,
        },
        planId: {
          type: 'string',
          description: 'Required when kind is PLAN_COVER',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  r2Upload(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UploadFileDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [],
        fileIsRequired: true,
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.uploadsService.r2Upload(user.sub, dto, file, {
      accountId: this.config.get<string>('R2_ACCOUNT_ID') ?? '',
      accessKeyId: this.config.get<string>('R2_ACCESS_KEY_ID') ?? '',
      secretAccessKey: this.config.get<string>('R2_SECRET_ACCESS_KEY') ?? '',
      bucket: this.config.get<string>('R2_BUCKET') ?? '',
      publicBaseUrl: this.config.get<string>('R2_PUBLIC_BASE_URL') ?? '',
      endpoint: this.config.get<string>('R2_ENDPOINT'),
    });
  }

  @Post('r2/multiple')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['files', 'kind', 'planId'],
      properties: {
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
        kind: {
          type: 'string',
          enum: [UploadedFileKind.PLAN_COVER],
          example: UploadedFileKind.PLAN_COVER,
        },
        planId: {
          type: 'string',
          description: 'Required for plan image uploads',
        },
      },
    },
  })
  @UseInterceptors(
    FilesInterceptor('files', 10, { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  r2UploadMany(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UploadFileDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.uploadsService.r2UploadMany(user.sub, dto, files, {
      accountId: this.config.get<string>('R2_ACCOUNT_ID') ?? '',
      accessKeyId: this.config.get<string>('R2_ACCESS_KEY_ID') ?? '',
      secretAccessKey: this.config.get<string>('R2_SECRET_ACCESS_KEY') ?? '',
      bucket: this.config.get<string>('R2_BUCKET') ?? '',
      publicBaseUrl: this.config.get<string>('R2_PUBLIC_BASE_URL') ?? '',
      endpoint: this.config.get<string>('R2_ENDPOINT'),
    });
  }

  @Post('iis')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'kind'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        kind: {
          type: 'string',
          enum: Object.values(UploadedFileKind),
          example: UploadedFileKind.PLAN_COVER,
        },
        planId: {
          type: 'string',
          description: 'Required when kind is PLAN_COVER',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  iisUpload(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UploadFileDto,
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

  @Post('iis/multiple')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['files', 'kind', 'planId'],
      properties: {
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
        kind: {
          type: 'string',
          enum: [UploadedFileKind.PLAN_COVER],
          example: UploadedFileKind.PLAN_COVER,
        },
        planId: {
          type: 'string',
          description: 'Required for plan image uploads',
        },
      },
    },
  })
  @UseInterceptors(
    FilesInterceptor('files', 10, { limits: { fileSize: 5 * 1024 * 1024 } }),
  )
  iisUploadMany(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: UploadFileDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.uploadsService.iisUploadMany(user.sub, dto, files, {
      uploadRoot:
        this.config.get<string>('IIS_UPLOAD_ROOT') ??
        'C:\\inetpub\\wwwroot\\planify_uploads',
      publicBaseUrl:
        this.config.get<string>('IIS_UPLOAD_PUBLIC_BASE_URL') ??
        'http://localhost/planify_uploads',
    });
  }
}
