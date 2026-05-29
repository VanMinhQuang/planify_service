import { CreatePlanDto } from '../../dto/plan.dto';

export class CreatePlanCommand {
  constructor(
    public readonly userId: string,
    public readonly input: CreatePlanDto,
  ) {}
}
