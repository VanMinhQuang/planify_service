import { PlanMemberRole } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateMemberRoleDto {
  @IsEnum(PlanMemberRole)
  role!: Exclude<PlanMemberRole, 'OWNER'>;
}
