import { PlanMemberRole } from '@prisma/client';

export class UpdateMemberRoleCommand {
  constructor(
    public readonly ownerId: string,
    public readonly planId: string,
    public readonly memberUserId: string,
    public readonly role: PlanMemberRole,
  ) {}
}
