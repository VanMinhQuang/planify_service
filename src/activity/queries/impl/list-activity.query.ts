import { ListActivityQueryDto } from '../../dto/activity-query.dto';

export class ListActivityQuery {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly query: ListActivityQueryDto,
  ) {}
}
