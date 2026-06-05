import { PlanMemberRole } from '@prisma/client';

export class CreateInviteCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly inviteeId?: string,
    public readonly role: PlanMemberRole = PlanMemberRole.EDITOR,
  ) {}
}
