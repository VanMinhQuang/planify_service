import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { RealtimeUserEvent } from '../../../common/events/impl/realtime-user.event';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { RemoveFriendCommand } from '../impl/remove-friend.command';

@CommandHandler(RemoveFriendCommand)
export class RemoveFriendHandler implements ICommandHandler<RemoveFriendCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: RemoveFriendCommand) {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          {
            requesterId: command.userId,
            addresseeId: command.friendUserId,
          },
          {
            requesterId: command.friendUserId,
            addresseeId: command.userId,
          },
        ],
      },
    });

    if (!friendship) {
      throw new NotFoundException('Friendship not found');
    }

    await this.prisma.friendship.delete({ where: { id: friendship.id } });

    this.eventBus.publish(
      new RealtimeUserEvent(command.friendUserId, 'friend:removed', {
        userId: command.userId,
        friendshipId: friendship.id,
      }),
    );

    return { ok: true };
  }
}
