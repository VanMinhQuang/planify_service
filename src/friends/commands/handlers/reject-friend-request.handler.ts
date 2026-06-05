import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { FriendshipStatus } from '@prisma/client';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { RejectFriendRequestCommand } from '../impl/reject-friend-request.command';

@CommandHandler(RejectFriendRequestCommand)
export class RejectFriendRequestHandler
  implements ICommandHandler<RejectFriendRequestCommand>
{
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: RejectFriendRequestCommand) {
    const request = await this.prisma.friendship.findUnique({
      where: { id: command.requestId },
    });
    if (!request || request.status !== FriendshipStatus.PENDING) {
      throw new NotFoundException('Friend request not found');
    }
    if (request.addresseeId !== command.userId) {
      throw new ForbiddenException('Only the addressee can reject this request');
    }

    await this.prisma.friendship.delete({ where: { id: command.requestId } });
    return { ok: true };
  }
}
