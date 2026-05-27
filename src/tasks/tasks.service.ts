import { Injectable, NotFoundException } from '@nestjs/common';
import { MembershipService } from '../common/membership/membership.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';

type TaskCreate = {
  title: string;
  assignedTo?: string;
  dueDate?: string;
};

type TaskUpdate = Partial<TaskCreate> & {
  isDone?: boolean;
};

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membership: MembershipService,
    private readonly realtime: RealtimeService,
  ) {}

  async list(userId: string, planId: string) {
    await this.membership.ensureMember(planId, userId);
    return this.prisma.task.findMany({
      where: { planId },
      orderBy: [{ isDone: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async create(userId: string, planId: string, input: TaskCreate) {
    await this.membership.ensureMember(planId, userId);
    if (input.assignedTo) {
      await this.membership.ensureUserInPlan(planId, input.assignedTo);
    }

    const task = await this.prisma.task.create({
      data: {
        planId,
        title: input.title,
        assignedTo: input.assignedTo,
        dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
        createdBy: userId,
      },
    });
    await this.createActivity(planId, userId, 'added task', task.title);
    this.realtime.emitToPlan(planId, 'task:created', task);
    return task;
  }

  async update(
    userId: string,
    planId: string,
    taskId: string,
    input: TaskUpdate,
  ) {
    await this.membership.ensureMember(planId, userId);
    if (input.assignedTo) {
      await this.membership.ensureUserInPlan(planId, input.assignedTo);
    }
    await this.ensureTask(planId, taskId);

    const task = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        title: input.title,
        isDone: input.isDone,
        assignedTo: input.assignedTo,
        dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
      },
    });
    await this.createActivity(
      planId,
      userId,
      input.isDone === true ? 'ticked task' : 'updated task',
      task.title,
    );
    this.realtime.emitToPlan(planId, 'task:updated', task);
    return task;
  }

  async delete(userId: string, planId: string, taskId: string) {
    await this.membership.ensureMember(planId, userId);
    const task = await this.ensureTask(planId, taskId);
    await this.prisma.task.delete({ where: { id: taskId } });
    await this.createActivity(planId, userId, 'deleted task', task.title);
    this.realtime.emitToPlan(planId, 'task:deleted', { id: taskId, planId });
    return { ok: true };
  }

  private async ensureTask(planId: string, taskId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, planId },
    });
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return task;
  }

  private async createActivity(
    planId: string,
    userId: string,
    action: string,
    targetTitle?: string,
  ) {
    const activity = await this.prisma.activity.create({
      data: { planId, userId, action, targetTitle },
    });
    this.realtime.emitToPlan(planId, 'activity:created', activity);
  }
}
