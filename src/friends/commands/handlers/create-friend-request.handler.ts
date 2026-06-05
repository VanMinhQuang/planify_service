import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { CommandHandler, EventBus, ICommandHandler } from "@nestjs/cqrs";
import { FriendshipStatus } from "@prisma/client";
import { safeUserSelect } from "../../../common/dto/user-response.dto";
import { RealtimeUserEvent } from "../../../common/events/impl/realtime-user.event";
import { PrismaService } from "../../../common/prisma/prisma.service";
import { CreateFriendRequestCommand } from "../impl/create-friend-request.command";

@CommandHandler(CreateFriendRequestCommand)
export class CreateFriendRequestHandler implements ICommandHandler<CreateFriendRequestCommand> {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: CreateFriendRequestCommand) {
    if (command.requesterId === command.addresseeId) {
      throw new BadRequestException("You cannot add yourself as a friend");
    }

    const [addressee, existing] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: command.addresseeId },
        select: { id: true },
      }),
      this.prisma.friendship.findFirst({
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
      }),
    ]);

    if (!addressee) {
      throw new NotFoundException("User not found");
    }
    if (existing) {
      if (
        existing.status === FriendshipStatus.PENDING &&
        existing.requesterId === command.addresseeId
      ) {
        const accepted = await this.prisma.friendship.update({
          where: { id: existing.id },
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
      throw new ConflictException("Friend request already exists");
    }

    const request = await this.prisma.friendship.create({
      data: {
        requesterId: command.requesterId,
        addresseeId: command.addresseeId,
        status: FriendshipStatus.PENDING,
      },
      include: {
        requester: { select: safeUserSelect },
        addressee: { select: safeUserSelect },
      },
    });
    this.eventBus.publish(
      new RealtimeUserEvent(
        command.addresseeId,
        "friend:request_created",
        request,
      ),
    );
    return request;
  }
}
