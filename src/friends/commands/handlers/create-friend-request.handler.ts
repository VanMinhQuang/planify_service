import { BadRequestException, ConflictException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { FriendshipStatus } from '@prisma/client';
import { RealtimeUserEvent } from '../../../common/events/impl/realtime-user.event';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CreateFriendRequestCommand } from '../impl/create-friend-request.command';

@CommandHandler(CreateFriendRequestCommand)
export class CreateFriendRequestHandler
  implements ICommandHandler<CreateFriendRequestCommand>
{
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: CreateFriendRequestCommand) {
    if (command.requesterId === command.addresseeId) {
      throw new BadRequestException('You cannot add yourself as a friend');
    }

    const existing = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          {
            requesterId: command.requesterId,
            addresseeId: command.addresseeId,
          },
          {
            requesterId: command.addresseeId,
            addresseeId: command.requesterId,
          },
        ],
      },
    });
    if (existing) {
      throw new ConflictException('Friend request already exists');
    }

    const request = await this.prisma.friendship.create({
      data: {
        requesterId: command.requesterId,
        addresseeId: command.addresseeId,
        status: FriendshipStatus.PENDING,
      },
      include: { requester: true, addressee: true },
    });
    this.eventBus.publish(
      new RealtimeUserEvent(
        command.addresseeId,
        'friend:request_created',
        request,
      ),
    );
    return request;
  }
}
