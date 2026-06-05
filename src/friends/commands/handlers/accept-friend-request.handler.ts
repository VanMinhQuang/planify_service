import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { CommandHandler, EventBus, ICommandHandler } from "@nestjs/cqrs";
import { FriendshipStatus } from "@prisma/client";
import { safeUserSelect } from "../../../common/dto/user-response.dto";
import { RealtimeUserEvent } from "../../../common/events/impl/realtime-user.event";
import { PrismaService } from "../../../common/prisma/prisma.service";
import { AcceptFriendRequestCommand } from "../impl/accept-friend-request.command";

@CommandHandler(AcceptFriendRequestCommand)
export class AcceptFriendRequestHandler implements ICommandHandler<AcceptFriendRequestCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: AcceptFriendRequestCommand) {
    const request = await this.prisma.friendship.findUnique({
      where: { id: command.requestId },
    });
    if (!request || request.status !== FriendshipStatus.PENDING) {
      throw new NotFoundException("Friend request not found");
    }
    if (request.addresseeId !== command.userId) {
      throw new ForbiddenException(
        "Only the addressee can accept this request",
      );
    }

    const accepted = await this.prisma.friendship.update({
      where: { id: command.requestId },
      data: { status: FriendshipStatus.ACCEPTED },
      include: {
        requester: { select: safeUserSelect },
        addressee: { select: safeUserSelect },
      },
    });
    this.eventBus.publish(
      new RealtimeUserEvent(
        accepted.requesterId,
        "friend:request_accepted",
        accepted,
      ),
    );
    this.eventBus.publish(
      new RealtimeUserEvent(
        accepted.addresseeId,
        "friend:request_accepted",
        accepted,
      ),
    );
    return accepted;
  }
}
