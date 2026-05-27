import { Injectable, NotFoundException } from '@nestjs/common';
import { safeUserSelect } from '../common/dto/user-response.dto';
import { MembershipService } from '../common/membership/membership.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';

@Injectable()
export class NotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly realtime: RealtimeService,
  ) {}

  async list(userId: string, planId: string) {
    await this.membership.ensureMember(planId, userId);
    return this.prisma.note.findMany({
      where: { planId },
      orderBy: { createdAt: 'desc' },
      include: { creator: { select: safeUserSelect } },
    });
  }

  async create(userId: string, planId: string, content: string) {
    await this.membership.ensureMember(planId, userId);
    const note = await this.prisma.note.create({
      data: { planId, content, createdBy: userId },
    });
    await this.createActivity(planId, userId, 'added note');
    this.realtime.emitToPlan(planId, 'note:created', note);
    return note;
  }

  async update(userId: string, planId: string, noteId: string, content: string) {
    await this.membership.ensureMember(planId, userId);
    await this.ensureNote(planId, noteId);
    const note = await this.prisma.note.update({
      where: { id: noteId },
      data: { content },
    });
    await this.createActivity(planId, userId, 'updated note');
    this.realtime.emitToPlan(planId, 'note:updated', note);
    return note;
  }

  async delete(userId: string, planId: string, noteId: string) {
    await this.membership.ensureMember(planId, userId);
    await this.ensureNote(planId, noteId);
    await this.prisma.note.delete({ where: { id: noteId } });
    await this.createActivity(planId, userId, 'deleted note');
    this.realtime.emitToPlan(planId, 'note:deleted', { id: noteId, planId });
    return { ok: true };
  }

  private async ensureNote(planId: string, noteId: string) {
    const note = await this.prisma.note.findFirst({
      where: { id: noteId, planId },
    });
    if (!note) {
      throw new NotFoundException('Note not found');
    }
    return note;
  }

  private async createActivity(planId: string, userId: string, action: string) {
    const activity = await this.prisma.activity.create({
      data: { planId, userId, action },
    });
    this.realtime.emitToPlan(planId, 'activity:created', activity);
  }
}
