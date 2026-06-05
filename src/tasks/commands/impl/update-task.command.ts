import { UpdateTaskDto } from '../../dto/task.dto';

export class UpdateTaskCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly taskId: string,
    public readonly input: UpdateTaskDto,
  ) {}
}
