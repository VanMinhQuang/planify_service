import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @ApiPropertyOptional({ description: 'Cursor item id from previous page' })
  @IsOptional()
  @IsString()
  cursor?: string;
}

export type PageInfo = {
  limit: number;
  nextCursor: string | null;
  hasNextPage: boolean;
  totalCount: number;
};

export type PaginatedResponse<T> = {
  items: T[];
  pageInfo: PageInfo;
};

export function takeForPage(pagination: PaginationQueryDto) {
  return pagination.limit + 1;
}

export function cursorArgs(
  pagination: PaginationQueryDto,
): Record<string, unknown> {
  return pagination.cursor
    ? { cursor: { id: pagination.cursor }, skip: 1 }
    : {};
}

export function paginateCursor<T extends { id: string }>(
  rows: T[],
  limit: number,
  totalCount: number,
): PaginatedResponse<T> {
  const hasNextPage = rows.length > limit;
  const items = hasNextPage ? rows.slice(0, limit) : rows;
  return {
    items,
    pageInfo: {
      limit,
      nextCursor: hasNextPage ? items.at(-1)?.id ?? null : null,
      hasNextPage,
      totalCount,
    },
  };
}
