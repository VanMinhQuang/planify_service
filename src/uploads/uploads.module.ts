import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { UploadsController } from './uploads.controller';
import { UploadsService } from './uploads.service';

@Module({
  imports: [CqrsModule],
  controllers: [UploadsController],
  providers: [UploadsService],
})
export class UploadsModule {}
