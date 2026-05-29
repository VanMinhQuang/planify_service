import { ConfigService } from '@nestjs/config';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { randomBytes } from 'crypto';
import { MembershipService } from '../../../common/membership/membership.service';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CreateInviteCommand } from '../impl/create-invite.command';

@CommandHandler(CreateInviteCommand)
export class CreateInviteHandler
  implements ICommandHandler<CreateInviteCommand>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly config: ConfigService,
  ) {}

  async execute(command: CreateInviteCommand) {
    await this.membership.ensureOwner(command.planId, command.userId);
    const code = randomBytes(9).toString('base64url');
    const invite = await this.prisma.inviteCode.create({
      data: {
        code,
        planId: command.planId,
        createdBy: command.userId,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      },
    });

    return {
      ...invite,
      url: `${this.config.get<string>('APP_DEEP_LINK_BASE')}/${code}`,
    };
  }
}
