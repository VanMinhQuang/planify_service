import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { InvitesService } from './invites.service';

@UseGuards(JwtAuthGuard)
@Controller()
export class InvitesController {
  constructor(private readonly invitesService: InvitesService) {}

  @Post('plans/:planId/invites')
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
  ) {
    return this.invitesService.create(user.sub, planId);
  }

  @Get('invites/:code')
  get(@Param('code') code: string) {
    return this.invitesService.get(code);
  }

  @Post('invites/:code/join')
  join(@CurrentUser() user: CurrentUserPayload, @Param('code') code: string) {
    return this.invitesService.join(user.sub, code);
  }
}
