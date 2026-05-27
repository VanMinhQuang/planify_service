import { Injectable } from '@nestjs/common';
import { safeUserSelect, UserResponseDto } from '../common/dto/user-response.dto';
import { PrismaService } from '../common/prisma/prisma.service';

type UpdateMeInput = {
  name?: string;
  avatarUrl?: string;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        ...safeUserSelect,
        notificationPreferences: true,
      },
    });
    return user;
  }

  async updateMe(userId: string, input: UpdateMeInput) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: input,
      select: safeUserSelect,
    });
    return UserResponseDto.from(user);
  }
}
