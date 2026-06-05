import { PlanCategory } from '@prisma/client';
import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';
import { PlanListStatus } from '../../dto/plan.dto';

export class ListPlansQuery {
  constructor(
    public readonly userId: string,
    public readonly filters: {
      status?: PlanListStatus;
      category?: PlanCategory;
    },
    public readonly pagination: PaginationQueryDto,
  ) {}
}
