import { ApiPropertyOptional } from '@nestjs/swagger';
import { PlanMemberRole } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateInviteDto {
  @ApiPropertyOptional({
    description: 'Friend/user id to send a direct plan invitation to',
  })
  @IsOptional()
  @IsString()
  inviteeId?: string;

  @ApiPropertyOptional({
    enum: PlanMemberRole,
    description: 'Role the invitee gets after accepting. OWNER is not allowed.',
    default: PlanMemberRole.EDITOR,
  })
  @IsOptional()
  @IsEnum(PlanMemberRole)
  role?: PlanMemberRole;
}
