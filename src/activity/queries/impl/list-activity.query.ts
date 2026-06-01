import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';

export class ListActivityQuery {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly pagination: PaginationQueryDto,
  ) {}
}
