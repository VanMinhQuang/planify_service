import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

class PreferenceDto {
  @IsOptional()
  @IsBoolean()
  planReminders?: boolean;

  @IsOptional()
  @IsBoolean()
  collaborationAlerts?: boolean;
}

class DeviceTokenDto {
  @IsString()
  token!: string;

  @IsString()
  platform!: string;
}

@UseGuards(JwtAuthGuard)
@Controller()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('notifications')
  list(@CurrentUser() user: CurrentUserPayload) {
    return this.notificationsService.list(user.sub);
  }

  @Patch('notifications/:notificationId/read')
  markRead(
    @CurrentUser() user: CurrentUserPayload,
    @Param('notificationId') notificationId: string,
  ) {
    return this.notificationsService.markRead(user.sub, notificationId);
  }

  @Get('notification-preferences')
  preferences(@CurrentUser() user: CurrentUserPayload) {
    return this.notificationsService.preferences(user.sub);
  }

  @Patch('notification-preferences')
  updatePreferences(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: PreferenceDto,
  ) {
    return this.notificationsService.updatePreferences(user.sub, dto);
  }

  @Post('device-tokens')
  saveDeviceToken(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: DeviceTokenDto,
  ) {
    return this.notificationsService.saveDeviceToken(user.sub, dto);
  }
}
