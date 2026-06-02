import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';

export class ListInvitationsQuery {
  constructor(
    public readonly userId: string,
    public readonly pagination: PaginationQueryDto,
  ) {}
}
