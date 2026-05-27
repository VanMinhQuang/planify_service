import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

type UpdateMeInput = {
  name?: string;
  avatarUrl?: string;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  getMe(userId: string) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { notificationPreferences: true },
    });
  }

  updateMe(userId: string, input: UpdateMeInput) {
    return this.prisma.user.update({
      where: { id: userId },
      data: input,
    });
  }
}
