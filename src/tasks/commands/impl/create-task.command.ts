import { CreateTaskDto } from '../../dto/task.dto';

export class CreateTaskCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly input: CreateTaskDto,
  ) {}
}
