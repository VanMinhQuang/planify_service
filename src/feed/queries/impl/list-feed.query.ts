import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';

export class ListFeedQuery {
  constructor(
    public readonly userId: string,
    public readonly pagination: PaginationQueryDto,
  ) {}
}
