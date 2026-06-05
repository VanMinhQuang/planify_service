import { UpdatePlanDto } from '../../dto/plan.dto';

export class UpdatePlanCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly input: UpdatePlanDto,
  ) {}
}
